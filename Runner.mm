#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#include <sys/file.h>
#include <unistd.h>
#import "Soundings.h"

static NSString *root,*file,*pausePath,*program;
static BOOL check;
static NSFileManager *fm;
static NSInteger number;
static NSString *day;
static BOOL store(NSDictionary *s){
    NSData *data=[NSJSONSerialization dataWithJSONObject:s options:NSJSONWritingSortedKeys error:nil];
    return data && [data writeToFile:file atomically:YES];
}
static BOOL eligible(){
    NSCalendar *cal=[[NSCalendar alloc]initWithCalendarIdentifier:NSCalendarIdentifierGregorian];
    cal.timeZone=[NSTimeZone timeZoneWithName:@"America/New_York"];
    NSDateFormatter *df=[NSDateFormatter new];
    df.locale=[NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];
    df.timeZone=cal.timeZone;df.dateFormat=@"yyyy-MM-dd";
    NSDate *now=NSDate.date;
    day=[df stringFromDate:now];
    number=162+[cal components:NSCalendarUnitDay fromDate:[df dateFromString:@"2026-12-24"] toDate:[cal startOfDayForDate:now] options:0].day;
    NSInteger minutes=60*[cal component:NSCalendarUnitHour fromDate:now]+[cal component:NSCalendarUnitMinute fromDate:now];
    file=[root stringByAppendingPathComponent:[NSString stringWithFormat:@"daily-%ld.json",(long)number]];
    // #162 already played and archived. Never replay a reserved guest dive.
    if(number<=162||minutes<7||minutes>=1433||[fm fileExistsAtPath:pausePath])return NO;
    if([fm fileExistsAtPath:file]){
        NSData *bytes=[NSData dataWithContentsOfFile:file];
        NSDictionary *old=bytes?[NSJSONSerialization JSONObjectWithData:bytes options:0 error:nil]:nil;
        if(![old isKindOfClass:NSDictionary.class]||[old[@"reserved"] boolValue]||[old[@"started"] boolValue])return NO;
    }
    return YES;
}
@interface Daily : NSObject<NSApplicationDelegate,WKNavigationDelegate>{
    NSWindow *window;
    WKWebView *web;
    NSDate *begin;
    NSDictionary *run;
    BOOL inFlight,stopping;
    id activity;
}
@end
@implementation Daily
-(void)end:(NSString *)problem{
    if(stopping)return;
    stopping=YES;
    if(check){fprintf(stderr,"%s\n",problem.UTF8String);exit(2);}
    NSMutableDictionary *finished=[run mutableCopy];
    if(problem.length)finished[@"problem"]=problem;
    if([finished[@"pending"] isKindOfClass:NSDictionary.class]&&finished[@"pending"][@"at"]){
        NSMutableDictionary *pending=[finished[@"pending"] mutableCopy];
        pending[@"status"]=@"unknown";
        pending[@"mode"]=[NSString stringWithFormat:@"Daily #%ld",(long)number];
        finished[@"events"]=[finished[@"events"] arrayByAddingObject:pending];
    }
    [finished removeObjectForKey:@"pending"];
    finished[@"running"]=@NO;
    if(!store(finished))exit(3);
    [web stopLoading];[window orderOut:nil];
    @try{
        if([finished[@"done"] boolValue] && renderDive(finished,root)){
            finished[@"surface"]=@YES;store(finished);
        }
    } @catch(NSException *err){
        fprintf(stderr,"Surface unavailable. Scores saved.\n");
    }
    exit(0);
}
-(void)tick{
    if(stopping)return;
    if(!check&&[fm fileExistsAtPath:pausePath]){[self end:@"Testing paused."];return;}
    if(-begin.timeIntervalSinceNow>([run[@"reserved"] boolValue]?360:40)){
        [self end:[run[@"reserved"] boolValue]?@"Stopped after the time limit. Unconfirmed answers were excluded.":@"Could not verify today’s start screen. Will check again."];return;
    }
    if(inFlight||!web.URL||(![run[@"started"] boolValue]&&web.loading))return;
    inFlight=YES;
    [web callAsyncJavaScript:program arguments:@{@"run":run,@"checkOnly":@(check)}
         inFrame:nil inContentWorld:WKContentWorld.defaultClientWorld
         completionHandler:^(id value,NSError *err){
        self->inFlight=NO;
        if(err){
            fprintf(stderr,"%s\n",err.localizedDescription.UTF8String);
            [self end:@"The game view changed. No further input sent."];return;
        }
        if(![value isKindOfClass:NSDictionary.class])return;
        if(check){
            if([value[@"ready"] boolValue]&&[value[@"number"] integerValue]>0){
                printf("Official Daily #%ld visible, Begin available. No interaction.\n",(long)[value[@"number"] integerValue]);exit(0);
            }
            return;
        }
        if([value isEqual:self->run])return;
        self->run=value;
        if(!store(value))exit(3);
        if([value[@"done"] boolValue])[self end:@""];
    }];
}
-(void)webView:(WKWebView *)w decidePolicyForNavigationAction:(WKNavigationAction *)a decisionHandler:(void (^)(WKNavigationActionPolicy))reply{
    NSURL *u=a.request.URL;
    BOOL ok=a.targetFrame.mainFrame && [u.absoluteString isEqual:@"https://krillion.io/"];
    reply(ok?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
-(void)webViewWebContentProcessDidTerminate:(WKWebView*)w{[self end:@"Guest window closed unexpectedly."];}
-(void)applicationDidFinishLaunching:(NSNotification *)n{
    activity=[NSProcessInfo.processInfo beginActivityWithOptions:NSActivityUserInitiatedAllowingIdleSystemSleep reason:@"Measure the scheduled Krillion Daily Dive"];
    begin=NSDate.date;
    run=@{@"day":day,@"number":@(number),@"running":@YES,@"events":@[],@"startTime":@([begin timeIntervalSince1970])};
    if(!check&&!store(run))exit(3);
    NSRect rect=NSMakeRect(0,0,1050,770);
    window=[[NSWindow alloc]initWithContentRect:rect styleMask:NSWindowStyleMaskTitled backing:NSBackingStoreBuffered defer:NO];
    WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
    if(@available(macOS 14.0,*)){
        cfg.websiteDataStore=[WKWebsiteDataStore dataStoreForIdentifier:[[NSUUID alloc]initWithUUIDString:@"C72BBF87-57F6-4D33-8BA4-06803C82BF01"]];
    }else cfg.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
    cfg.mediaTypesRequiringUserActionForPlayback=WKAudiovisualMediaTypeAll;
    web=[[WKWebView alloc]initWithFrame:rect configuration:cfg];web.navigationDelegate=self;
    window.contentView=web;[window setFrameOrigin:NSMakePoint(-5000,-5000)];[window orderBack:nil];
    [web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:@"https://krillion.io/"] cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:22]];
    [NSTimer scheduledTimerWithTimeInterval:.44 repeats:YES block:^(NSTimer *t){[self tick];}];
}
@end
int main(int argc,char **argv){@autoreleasepool{
    check=argc==2&&!strcmp(argv[1],"--check");
    if(!check&&!(argc==2&&!strcmp(argv[1],"--run")))return 64;
    fm=NSFileManager.defaultManager;
    root=[NSSearchPathForDirectoriesInDomains(NSApplicationSupportDirectory,NSUserDomainMask,YES).firstObject stringByAppendingPathComponent:@"Krill Tree"];
    pausePath=[root stringByAppendingPathComponent:@"paused"];
    if(![fm createDirectoryAtPath:root withIntermediateDirectories:YES attributes:nil error:nil])return 1;
    int lock=open([root stringByAppendingPathComponent:@"daily.lock"].fileSystemRepresentation,O_CREAT|O_RDWR,0600);
    if(lock<0)return 2;
    if(flock(lock,LOCK_EX|LOCK_NB))return 0;
    if(!eligible()&&!check){printf("No new eligible dive. Daily #%ld, %s.\n",(long)number,day.UTF8String);return 0;}
    NSString *dir=[[[NSString stringWithUTF8String:argv[0]] stringByStandardizingPath].stringByDeletingLastPathComponent.stringByDeletingLastPathComponent stringByAppendingPathComponent:@"Resources"];
    NSString *logic=[NSString stringWithContentsOfFile:[dir stringByAppendingPathComponent:@"ui/trials.js"] encoding:NSUTF8StringEncoding error:nil];
    NSString *driver=[NSString stringWithContentsOfFile:[dir stringByAppendingPathComponent:@"Driver.js"] encoding:NSUTF8StringEncoding error:nil];
    if(!logic.length||!driver.length)return 4;
    program=[logic stringByAppendingFormat:@"\n%@",driver];
    NSApplication *app=NSApplication.sharedApplication;
    [app setActivationPolicy:NSApplicationActivationPolicyAccessory];
    Daily *delegate=[Daily new];app.delegate=delegate;[app run];(void)delegate;
    return 0;
}}
