// Four perspectives per completed daily dive. The local Soundings Math CLI
// renders the same equation as the three embedded historical motion studies.
static BOOL renderDive(NSDictionary *run,NSString *root){
    NSFileManager *fm=NSFileManager.defaultManager;
    NSString *cli=[NSHomeDirectory() stringByAppendingPathComponent:@".local/bin/math3d"];
    if(![fm isExecutableFileAtPath:cli])return NO;
    int scores[7]={};int count=0;
    for(NSDictionary *r in run[@"events"]){
        NSInteger i=[r[@"slot"] integerValue]-1;
        if(i>=0 && i<7 && [r[@"points"] intValue]>0){
            scores[i]=[r[@"points"] intValue];count++;
        }
    }
    if(!count)return NO;
    NSMutableArray *peaks=[NSMutableArray array];
    for(int i=0;i<7;i++)if(scores[i]){
        NSString *x=i==3?@"x":[NSString stringWithFormat:@"(x%+.2f)",(3-i)*.75];
        [peaks addObject:[NSString stringWithFormat:@"%g*exp(-9*%@^2)",scores[i]/50.,x]];
    }
    NSString *eq=[NSString stringWithFormat:@"exp(-1*y^2)*(%@)",[peaks componentsJoinedByString:@"+"]];
    NSDictionary *settings=@{@"scene":@"Custom surface",@"size":@"720p",@"style":@"studio",
      @"grid":@YES,@"labels":@NO,@"orbit":@360,@"pitch":@26,@"yaw":@28,@"zoom":@1.12,
      @"equation":eq,@"seconds":@12,@"moment":@[@.387,@.47,@.70,@.05]};
    NSData *config=[NSJSONSerialization dataWithJSONObject:settings options:0 error:nil];
    NSTask *tool=[NSTask new];tool.executableURL=[NSURL fileURLWithPath:cli];
    tool.arguments=@[@"preview",[[NSString alloc]initWithData:config encoding:NSUTF8StringEncoding]];
    NSPipe *pipe=[NSPipe pipe];tool.standardOutput=pipe;
    if(![tool launchAndReturnError:nil])return NO;
    NSDate *start=NSDate.date;
    while(tool.running && -start.timeIntervalSinceNow<30)[NSThread sleepForTimeInterval:.1];
    if(tool.running){[tool terminate];return NO;}
    NSString *log=[[NSString alloc]initWithData:pipe.fileHandleForReading.readDataToEndOfFile encoding:NSUTF8StringEncoding];
    if(tool.terminationStatus||![log containsString:@"Pictures: "])return NO;
    NSString *src=[[[log componentsSeparatedByString:@"Pictures: "] lastObject] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
    if(![src.lastPathComponent hasPrefix:@"math3d-"]||![src.stringByDeletingLastPathComponent.stringByResolvingSymlinksInPath isEqual:NSTemporaryDirectory().stringByStandardizingPath.stringByResolvingSymlinksInPath])return NO;
    NSString *dest=[root stringByAppendingPathComponent:[NSString stringWithFormat:@"surface-%ld",(long)[run[@"number"] integerValue]]];
    if(![fm createDirectoryAtPath:dest withIntermediateDirectories:YES attributes:nil error:nil])return NO;
    for(int j=1;j<=4;j++){
        NSString *p=[src stringByAppendingPathComponent:[NSString stringWithFormat:@"%d.png",j]];
        NSData *frame=[NSData dataWithContentsOfFile:p];
        if(!frame)return NO;
        NSBitmapImageRep *image=[NSBitmapImageRep imageRepWithData:frame];
        NSData *jpeg=[image representationUsingType:NSBitmapImageFileTypeJPEG properties:@{NSImageCompressionFactor:@.92}];
        if(!jpeg||![jpeg writeToFile:[dest stringByAppendingPathComponent:[NSString stringWithFormat:@"%d.jpg",j]] atomically:YES])return NO;
        [fm removeItemAtPath:p error:nil];
    }
    rmdir(src.fileSystemRepresentation);
    [config writeToFile:[dest stringByAppendingPathComponent:@"scene.json"] atomically:YES];
    return YES;
}
