#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import "Analysis.h"
#import "Recorder.h"
#import "Schedule.h"
static NSString *webPath;
@interface KrillApp : NSObject <NSApplicationDelegate,WKScriptMessageHandler,WKNavigationDelegate>{
    GuestRecorder *guest;
    NSMutableArray *records;
    NSWindow *window;
    WKWebView *web;
    dispatch_queue_t queue;
    Engine engine;
    BOOL busy,strict;
    NSInteger limit;
    NSString *warning;
    NSTimer *timer;
    NSDate *lastCheck;
    NSString *lastDay;
    NSDictionary *previousDaily;
}
@end
@implementation KrillApp
-(void)emit:(NSString *)event body:(id)value {
    NSData *data=encoded(@[event,value]);
    NSString *json=[[NSString alloc]initWithData:data encoding:NSUTF8StringEncoding];
    dispatch_async(dispatch_get_main_queue(), ^{
        [self->web evaluateJavaScript:[NSString stringWithFormat:@"window.receive(...%@)",json] completionHandler:nil];
    });
}
-(void)refresh:(id)sender{[self run:YES];}
-(void)words:(id)sender{[web evaluateJavaScript:@"showWords()" completionHandler:nil];}
-(void)info:(id)sender{[web evaluateJavaScript:@"showMethod()" completionHandler:nil];}
-(void)run:(BOOL)online {
    if(busy)return;
    busy=YES;
    if(online){lastCheck=NSDate.date;lastDay=today();}
    [self emit:@"busy" body:online?@"Checking the answer archive":@"Opening saved dives"];
    dispatch_async(queue,^{
        @autoreleasepool {
            @try{
                Notify note=^(NSString *s){[self emit:@"busy" body:s];};
                NSArray *days=cached();
                if(online){
                    NSString *issue=nil;
                    @try {days=syncArchive(note,&issue);}
                    @catch(NSException *e){issue=[e.reason stringByAppendingString:@" Using saved dives."];}
                    self->warning=issue;
                }
                if(!days.count && !online){
                    dispatch_async(dispatch_get_main_queue(),^{self->busy=NO;[self run:YES];});
                    return;
                }
                NSUInteger n=self->limit?MIN(self->limit,days.count):days.count;
                NSArray *selected=[days subarrayWithRange:NSMakeRange(0,n)];
                NSDictionary *r=self->engine.run(selected,self->strict,note);
                NSDictionary *meta=@{@"available":@(days.count),@"limit":@(self->limit),
                    @"lag":@(![today() isEqual:days.firstObject[@"date"]]),@"warning":self->warning?:@"",@"online":@(online)};
                [self emit:@"data" body:@{@"report":r,@"meta":meta}];
            }@catch(NSException *e){
                [self emit:@"error" body:e.reason];
            }
            dispatch_async(dispatch_get_main_queue(),^{self->busy=NO;
                if(!self->lastCheck && !online)[self run:YES];
            });
        }
    });
}
-(void)readDaily{
    if(!folder)return;
    NSDictionary *daily=dailyStatus();
    if(![daily isEqual:previousDaily]){
        previousDaily=daily;[self emit:@"daily" body:daily];
    }
}
-(void)checkClock{
    [self readDaily];
    if(!busy && lastCheck && (![[self->lastDay description] isEqualToString:today()] || -lastCheck.timeIntervalSinceNow>=10800))[self run:YES];
}
-(void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message{
    if(!message.frameInfo.mainFrame || !message.frameInfo.request.URL.isFileURL || ![message.body isKindOfClass:NSDictionary.class])return;
    NSDictionary *m=message.body;NSString *op=m[@"op"];
    if([op isEqual:@"start"]){
        previousDaily=nil;[self readDaily];
        NSArray *saved=load(@"scored-corrections.json");
        records=[saved isKindOfClass:NSArray.class]?[saved mutableCopy]:[NSMutableArray array];
        [self emit:@"records" body:records];
        [self run:NO];return;
    }
    if([op isEqual:@"pause"]){
        if([m[@"value"] boolValue]){
            [NSData.data writeToFile:path(@"paused") atomically:YES];
        }else{
            [NSFileManager.defaultManager removeItemAtPath:path(@"paused") error:nil];
            NSTask *t=[NSTask new];t.executableURL=[NSURL fileURLWithPath:@"/bin/launchctl"];
            t.arguments=@[@"kickstart",[NSString stringWithFormat:@"gui/%d/%@",getuid(),dailyLabel]];
            [t launchAndReturnError:nil];
        }
        [self readDaily];return;
    }
    if([op isEqual:@"surface"]){
        [self emit:@"surface" body:surfaceImage([m[@"number"] integerValue],[m[@"angle"] integerValue])];return;
    }
    if([op isEqual:@"record"]){
        if(!guest)guest=[GuestRecorder new];
        [guest show:^(NSDictionary *test){
            NSMutableArray *changed=[self->records mutableCopy];
            [changed addObject:test];save(@"scored-corrections.json",encoded(changed));
            self->records=changed;
            [self emit:@"records" body:changed];
        }];
        return;
    }
    if([op isEqual:@"refresh"]){[self run:YES];return;}
    if(([op isEqual:@"copy"] || [op isEqual:@"play"]) && regex(m[@"word"],@"^[a-z]{1,30}$")){
        [NSPasteboard.generalPasteboard clearContents];
        [NSPasteboard.generalPasteboard setString:m[@"word"] forType:NSPasteboardTypeString];
        if([op isEqual:@"play"]){
            [NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"https://krillion.io/"]];
        }
        [self emit:@"copied" body:m[@"word"]];return;
    }
    if([op isEqual:@"parent"]){
        NSArray *labels=m[@"words"], *pairs=m[@"seen"];
        if(![labels isKindOfClass:NSArray.class] || labels.count<2 || ![pairs isKindOfClass:NSArray.class])return;
        for(id w in labels)if(!regex(w,@"^[a-z]{1,12}$"))return;
        for(id p in pairs)if(![p isKindOfClass:NSArray.class] || [p count]!=2 ||
            !regex(p[0],@"^[a-z]{1,10}$") || !regex(p[1],@"^[a-z]{1,12}$"))return;
        if(busy||!engine.tree){[self emit:@"parent" body:@{@"id":m[@"id"],@"retry":@YES}];return;}
        BOOL model=strict;
        dispatch_async(queue,^{
            @autoreleasepool {
                NSDictionary *answer=self->engine.parent(labels,pairs,model);
                [self emit:@"parent" body:@{@"id":m[@"id"],@"answer":answer}];
            }
        });
        return;
    }
    if(busy)return;
    if([op isEqual:@"select"] && [@[@0,@1,@3,@7] containsObject:m[@"limit"]]){
        limit=[m[@"limit"] integerValue];strict=[m[@"strict"] boolValue];[self run:NO];return;
    }
    if([op isEqual:@"test"] && regex(m[@"word"],@"^[a-z]{1,10}$") && engine.tree){
        [self emit:@"tested" body:details(*engine.tree,pack(str(m[@"word"])),strict)];
    }
}
-(void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))decision{
    NSURL *u=action.request.URL;
    if(u.fileURL && [u.path isEqualToString:webPath]){decision(WKNavigationActionPolicyAllow);return;}
    if(action.navigationType==WKNavigationTypeLinkActivated && [u.scheme isEqual:@"https"] && [@[@"krillionanswers.top",@"krillion.io",@"parv.bearblog.dev"] containsObject:u.host])
        [NSWorkspace.sharedWorkspace openURL:u];
    decision(WKNavigationActionPolicyCancel);
}
-(void)webViewWebContentProcessDidTerminate:(WKWebView *)view{[view reload];}
-(BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender{return YES;}
-(void)applicationDidBecomeActive:(NSNotification *)n{[self checkClock];}
-(void)applicationDidFinishLaunching:(NSNotification *)n{
    folder=[NSSearchPathForDirectoriesInDomains(NSApplicationSupportDirectory,NSUserDomainMask,YES).firstObject stringByAppendingPathComponent:@"Krill Tree"];
    [[NSFileManager defaultManager]createDirectoryAtPath:folder withIntermediateDirectories:YES attributes:nil error:nil];
    queue=dispatch_queue_create("local.krilltree.analysis",DISPATCH_QUEUE_SERIAL);
    NSMenu *bar=[NSMenu new];
    NSMenu *app=[[NSMenu alloc]initWithTitle:@"Krill Tree"];[bar addItemWithTitle:@"Krill Tree" action:NULL keyEquivalent:@""].submenu=app;
    [app addItemWithTitle:@"Word list…" action:@selector(words:) keyEquivalent:@"l"].target=self;
    [app addItemWithTitle:@"How Krill Tree works" action:@selector(info:) keyEquivalent:@"?"].target=self;
    [app addItemWithTitle:@"Refresh dives" action:@selector(refresh:) keyEquivalent:@"r"].target=self;
    [app addItem:NSMenuItem.separatorItem];
    [app addItemWithTitle:@"Hide Krill Tree" action:@selector(hide:) keyEquivalent:@"h"];
    [app addItemWithTitle:@"Quit Krill Tree" action:@selector(terminate:) keyEquivalent:@"q"];
    NSMenu *edit=[[NSMenu alloc]initWithTitle:@"Edit"];[bar addItemWithTitle:@"Edit" action:NULL keyEquivalent:@""].submenu=edit;
    [edit addItemWithTitle:@"Undo" action:@selector(undo:) keyEquivalent:@"z"];
    [edit addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
    NSMenu *win=[[NSMenu alloc]initWithTitle:@"Window"];[bar addItemWithTitle:@"Window" action:NULL keyEquivalent:@""].submenu=win;
    [win addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [win addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
    NSApp.mainMenu=bar;
    NSRect screen=NSScreen.mainScreen.visibleFrame;
    NSRect rect=NSMakeRect(0,0,MIN(1190,NSWidth(screen)-48),MIN(930,NSHeight(screen)-55));
    window=[[NSWindow alloc]initWithContentRect:rect styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskResizable|NSWindowStyleMaskMiniaturizable|NSWindowStyleMaskClosable backing:NSBackingStoreBuffered defer:NO];
    window.title=@"Krill Tree";window.minSize=NSMakeSize(820,580);
    window.appearance=[NSAppearance appearanceNamed:NSAppearanceNameAqua];
    window.backgroundColor=[NSColor colorWithWhite:0.98 alpha:1];
    window.releasedWhenClosed=NO;
    WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
    cfg.mediaTypesRequiringUserActionForPlayback=WKAudiovisualMediaTypeNone;
    cfg.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
    [cfg.userContentController addScriptMessageHandler:self name:@"krill"];
    web=[[WKWebView alloc]initWithFrame:rect configuration:cfg];web.navigationDelegate=self;
    window.contentView=web;
    NSURL *dir=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"ui" isDirectory:YES];
    NSURL *file=[dir URLByAppendingPathComponent:@"index.html"];webPath=file.path;
    [web loadFileURL:file allowingReadAccessToURL:dir];
    [window center];[window setFrameAutosaveName:@"KrillTreeWindow"];[window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
    [NSTimer scheduledTimerWithTimeInterval:5 repeats:YES block:^(NSTimer *t){[self readDaily];}];
    timer=[NSTimer scheduledTimerWithTimeInterval:120 repeats:YES block:^(NSTimer *t){[self checkClock];}];
}
@end
int main(int argc,char **argv){
    @autoreleasepool {
        NSApplication *app=NSApplication.sharedApplication;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        KrillApp *delegate=[KrillApp new];app.delegate=delegate;
        [app run];
        (void)delegate;
    }
    return 0;
}
