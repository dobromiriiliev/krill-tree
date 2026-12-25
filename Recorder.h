// Separate opt-in game window with no connection to the main JS message handler.
@interface GuestRecorder : NSObject <NSWindowDelegate,WKNavigationDelegate>{
 NSWindow *panel;
 WKWebView *game;
 NSTextField *statusLabel;
 NSTimer *poll;
 NSString *watch;
 BOOL pending;
 void (^saveRecord)(NSDictionary *);
}
-(void)show:(void (^)(NSDictionary *))update;
@end
@implementation GuestRecorder
-(void)show:(void (^)(NSDictionary *))update{
 if(panel){[panel makeKeyAndOrderFront:nil];return;}
 saveRecord=[update copy];
 watch=[NSString stringWithContentsOfURL:[NSBundle.mainBundle URLForResource:@"Witness" withExtension:@"js"] encoding:NSUTF8StringEncoding error:nil];
 if(!watch)return;
 NSSize screen=NSScreen.mainScreen.visibleFrame.size;
 NSRect rc=NSMakeRect(0,0,MIN(screen.width-60,1000),MIN(screen.height-65,810));
 panel=[[NSWindow alloc]initWithContentRect:rc styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable|NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
 panel.title=@"Krillion · Separate guest session";panel.releasedWhenClosed=NO;panel.delegate=self;panel.minSize=NSMakeSize(680,545);
 statusLabel=[NSTextField labelWithString:@"Krill Tree records scored corrections in this guest window only. Close this window to stop."];
 statusLabel.frame=NSMakeRect(12,rc.size.height-28,rc.size.width-24,22);
 statusLabel.autoresizingMask=NSViewMinYMargin|NSViewWidthSizable;
 [panel.contentView addSubview:statusLabel];
 WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
 cfg.websiteDataStore=WKWebsiteDataStore.defaultDataStore;
 game=[[WKWebView alloc]initWithFrame:NSMakeRect(0,0,rc.size.width,rc.size.height-34) configuration:cfg];
 game.autoresizingMask=NSViewHeightSizable|NSViewWidthSizable;game.navigationDelegate=self;
 [panel.contentView addSubview:game];
 [panel center];[panel makeKeyAndOrderFront:nil];
 [game loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:@"https://krillion.io/"]]];
 poll=[NSTimer scheduledTimerWithTimeInterval:.27 repeats:YES block:^(NSTimer *t){
    if(!self->game||self->pending||!self->panel.isVisible)return;
    self->pending=YES;
    WKWebView *origin=self->game;
    [origin evaluateJavaScript:self->watch inFrame:nil inContentWorld:WKContentWorld.defaultClientWorld completionHandler:^(id value,NSError *e){
        self->pending=NO;
        if(e||origin!=self->game||![value isKindOfClass:NSDictionary.class]||![origin.URL.host isEqual:@"krillion.io"])return;
        if(!regex(value[@"mode"],@"^(Daily|Endless) #[0-9]+$")||!regex(value[@"word"],@"^[a-z]{1,30}$")||
           ![value[@"answer"] isKindOfClass:NSString.class]||![value[@"question"] isKindOfClass:NSString.class]||
           !([@[@10,@15,@30,@60,@85,@100] containsObject:value[@"points"]]))return;
        NSMutableDictionary *item=[value mutableCopy];item[@"at"]=today();
        @try{
           self->saveRecord(item);
           self->statusLabel.stringValue=[NSString stringWithFormat:@"Saved to Verified · %@ → %@ · %@ pts",item[@"word"],item[@"answer"],item[@"points"]];
        }@catch(NSException *ex){self->statusLabel.stringValue=@"Couldn’t save this result on disk.";}
    }];
 }];
}
-(void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))completion{
 NSURL *u=action.request.URL;
 BOOL allowed=[u.scheme isEqual:@"https"]&&[u.host isEqual:@"krillion.io"]&&[@[@"/",@"/unlimited/classic",@"/unlimited/classic/"] containsObject:u.path];
 if(action.targetFrame.isMainFrame&&!allowed){self->statusLabel.stringValue=@"Use the separate browser for other modes. This window records Daily and Classic Endless only.";completion(WKNavigationActionPolicyCancel);return;}
 completion(WKNavigationActionPolicyAllow);
}
-(void)windowWillClose:(NSNotification *)n{
 [poll invalidate];poll=nil;[game stopLoading];game.navigationDelegate=nil;game=nil;panel.delegate=nil;panel=nil;saveRecord=nil;
}
@end
