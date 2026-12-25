#import <Foundation/Foundation.h>
#include "Tree.hpp"
using namespace krill;
static NSString *const site=@"https://krillionanswers.top";
static NSString *const finder=@"/x36x/finder/dates";
static NSString *folder;
static NSString *ns(const string &s){return [NSString stringWithUTF8String:s.c_str()];}
static string str(NSString *s){return s ? string(s.UTF8String) : "";}

static NSString *path(NSString *file){return [folder stringByAppendingPathComponent:file];}
static void ensure(BOOL ok,NSString *reason){
    if(!ok) @throw [NSException exceptionWithName:@"Archive" reason:reason userInfo:nil];
}
static NSData *encoded(id obj){
    return [NSJSONSerialization dataWithJSONObject:obj options:0 error:nil];
}
static id parsed(NSData *data){
    return data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil]:nil;
}
static id load(NSString *file){ return parsed([NSData dataWithContentsOfFile:path(file)]); }
static void save(NSString *file,NSData *data){
    ensure([data writeToFile:path(file) atomically:YES],@"Could not save the local copy. Check available disk space.");
}
static BOOL regex(NSString *s,NSString *pattern){
    return [s isKindOfClass:NSString.class] && [s rangeOfString:pattern options:NSRegularExpressionSearch].location!=NSNotFound;
}
static NSString *today(){
    NSDateFormatter *df=[NSDateFormatter new]; df.locale=[NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];
    df.timeZone=[NSTimeZone timeZoneWithName:@"America/New_York"]; df.dateFormat=@"yyyy-MM-dd";
    return [df stringFromDate:NSDate.date];
}
static NSData *download(NSString *suffix){
    NSURL *url=[NSURL URLWithString:[site stringByAppendingString:suffix]];
    NSURLSessionConfiguration *cfg=[NSURLSessionConfiguration ephemeralSessionConfiguration];
    cfg.HTTPCookieStorage=nil;cfg.URLCredentialStorage=nil;cfg.URLCache=nil;
    cfg.timeoutIntervalForRequest=15;cfg.timeoutIntervalForResource=60;
    NSURLSession *session=[NSURLSession sessionWithConfiguration:cfg];
    __block NSData *data=nil;
    dispatch_semaphore_t done=dispatch_semaphore_create(0);
    NSURLSessionDataTask *task=[session dataTaskWithURL:url completionHandler:^(NSData *d,NSURLResponse *r,NSError *err){
        if(!err && [r isKindOfClass:NSHTTPURLResponse.class] && ((NSHTTPURLResponse*)r).statusCode==200 &&
           [r.URL.host isEqualToString:url.host] && [r.URL.scheme isEqualToString:@"https"] && d.length<64*1024*1024)data=d;
        dispatch_semaphore_signal(done);
    }];
    [task resume];dispatch_semaphore_wait(done,DISPATCH_TIME_FOREVER);[session finishTasksAndInvalidate];
    return data;
}
static NSArray *parts(NSDictionary *d) {
    NSArray *files=d[@"urls"]?:@[d[@"url"]?:@""];
    ensure([files isKindOfClass:NSArray.class] && files.count && files.count<=50,@"Invalid list of answer files.");
    for(NSString *u in files) ensure(regex(u,@"^/[A-Za-z0-9_-]+/finder-[0-9]{4}-[0-9]{2}-[0-9]{2}(-p[0-9]+)?[.][A-Za-z0-9_-]+[.]json$"),@"The archive changed its file names.");
    return files;
}
static NSArray *indexDates(id root){
    ensure([root isKindOfClass:NSDictionary.class],@"No valid date index.");
    NSArray *days=root[@"dates"];
    ensure([days isKindOfClass:NSArray.class] && days.count,@"The archive has no dates yet.");
    NSMutableArray *valid=[NSMutableArray array];NSMutableSet *known=[NSMutableSet set];
    NSString *now=today();
    for(NSDictionary *d in days){
        ensure([d isKindOfClass:NSDictionary.class] && regex(d[@"date"],@"^[0-9]{4}-[0-9]{2}-[0-9]{2}$") &&
               [d[@"day"] isKindOfClass:NSNumber.class] && [d[@"total"] intValue]>0,@"Invalid dive metadata.");
        if([now compare:d[@"date"]]==NSOrderedAscending || [known containsObject:d[@"date"]])continue;
        [known addObject:d[@"date"]];[valid addObject:d];
    }
    [valid sortUsingComparator:^NSComparisonResult(id a,id b){return [b[@"date"] compare:a[@"date"]];}];
    ensure(valid.count>0,@"No released dives.");
    return [valid subarrayWithRange:NSMakeRange(0,MIN(DAYS,valid.count))];
}
static NSArray *sheets(NSDictionary *d,BOOL allowDownload){
    NSMutableArray *questions=[NSMutableArray array];NSInteger count=0;
    for(NSString *url in parts(d)){
        NSString *file=url.lastPathComponent;
        NSData *data=[NSData dataWithContentsOfFile:path(file)];
        id part=parsed(data);BOOL fresh=NO;
        if(!part && allowDownload){
            data=download(url);part=parsed(data);fresh=YES;
        }
        ensure([part isKindOfClass:NSDictionary.class] && [part[@"date"] isEqual:d[@"date"]] &&
               [part[@"day"] isEqual:d[@"day"]] && [part[@"prompts"] isKindOfClass:NSArray.class],@"A sheet is missing or does not match its date.");
        for(NSDictionary *p in part[@"prompts"]){
            ensure([p isKindOfClass:NSDictionary.class] && [p[@"i"] intValue]==questions.count+1 &&
                   [p[@"text"] isKindOfClass:NSString.class] && [p[@"text"] length]>0 &&
                   [p[@"answers"] isKindOfClass:NSArray.class] && [p[@"answers"] count]>0 &&
                   [p[@"answers"] count]==[p[@"total"] intValue],@"An answer list is incomplete.");
            for(NSArray *row in p[@"answers"])
                ensure([row isKindOfClass:NSArray.class] && row.count>=2 && [row[0] isKindOfClass:NSString.class] &&
                       [row[1] isKindOfClass:NSNumber.class] && [row[1] intValue]>=0 && [row[1] intValue]<6,@"Unexpected answer or tier.");
            [questions addObject:p];count+=[p[@"answers"] count];
        }
        if(fresh)save(file,data);
    }
    ensure(questions.count==7 && count==[d[@"total"] integerValue],@"The published dive is incomplete.");
    return questions;
}
static NSArray *cached(){
    @try {return indexDates(load(@"index.json"));} @catch(NSException *e){return @[];}
}
typedef void (^Notify)(NSString *);
static NSArray *syncArchive(Notify notify,NSString **warning){
    notify(@"Checking the answer archive");
    NSData *raw=download(finder);
    if(!raw){
        // The site occasionally rotates its public asset prefix. Read the two
        // same-origin references as text only. Never execute downloaded scripts.
        NSData *page=download(@"/krillion-answer-finder");
        NSString *html=page?[[NSString alloc] initWithData:page encoding:NSUTF8StringEncoding]:@"";
        NSRange ref=[html rangeOfString:@"/[A-Za-z0-9_-]+/t-krillion-answer-finder[.][a-zA-Z0-9]+[.]js" options:NSRegularExpressionSearch];
        if(ref.location!=NSNotFound && html){
            NSData *asset=download([html substringWithRange:ref]);
            NSString *contents=asset?[[NSString alloc] initWithData:asset encoding:NSUTF8StringEncoding]:@"";
            NSRange r=[contents rangeOfString:@"/[a-zA-Z0-9_-]+/finder/dates" options:NSRegularExpressionSearch];
            if(contents && r.location!=NSNotFound && ![[contents substringWithRange:r] isEqual:finder])raw=download([contents substringWithRange:r]);
        }
    }
    ensure(raw!=nil,@"Archive unreachable.");
    NSArray *remote=indexDates(parsed(raw)), *old=cached();
    NSMutableDictionary *merged=[NSMutableDictionary dictionary];
    for(NSDictionary *d in old)merged[d[@"date"]]=d;
    for(NSDictionary *d in remote){
        @autoreleasepool {
            @try {
                BOOL ready=[merged[d[@"date"]] isEqual:d];
                for(NSString *u in parts(d))ready &= [[NSFileManager defaultManager] fileExistsAtPath:path(u.lastPathComponent)];
                if(!ready){
                    notify([NSString stringWithFormat:@"Checking dive #%@",d[@"day"]]);
                    sheets(d,YES);
                }
                merged[d[@"date"]]=d;
            } @catch(NSException *e){
                *warning=[NSString stringWithFormat:@"Couldn’t update %@. %@",d[@"date"],e.reason];
            }
        }
    }
    NSArray *result=indexDates(@{@"dates":merged.allValues});
    save(@"index.json",encoded(@{@"dates":result}));
    return result;
}
