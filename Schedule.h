static NSString *const dailyLabel=@"local.dobi.krill-tree.daily";
static NSString *agentPath(){
    return [NSHomeDirectory() stringByAppendingPathComponent:@"Library/LaunchAgents/local.dobi.krill-tree.daily.plist"];
}
static NSDictionary *dailyStatus(){
    NSFileManager *fm=NSFileManager.defaultManager;
    NSMutableArray *days=[NSMutableArray array];
    for(NSString *name in [fm contentsOfDirectoryAtPath:folder error:nil]){
        if(!regex(name,@"^daily-[0-9]+\\.json$"))continue;
        NSDictionary *v=load(name);
        if(![v isKindOfClass:NSDictionary.class]||![v[@"events"] isKindOfClass:NSArray.class])continue;
        if([v[@"running"] boolValue]&&NSDate.date.timeIntervalSince1970-[v[@"startTime"] doubleValue]>390){
            NSMutableDictionary *stale=[v mutableCopy];stale[@"running"]=@NO;stale[@"problem"]=@"Interrupted. Missing outcomes are excluded.";v=stale;
        }
        [days addObject:v];
    }
    [days sortUsingComparator:^NSComparisonResult(NSDictionary *a,NSDictionary *b){return [b[@"number"] compare:a[@"number"]];}];
    return @{@"days":days,@"today":today(),@"paused":@([fm fileExistsAtPath:path(@"paused")]),
        @"installed":@([fm fileExistsAtPath:agentPath()])};
}
static NSDictionary *surfaceImage(NSInteger n,NSInteger angle){
    if(n<163||angle<1||angle>4)return @{};
    NSString *name=[NSString stringWithFormat:@"surface-%ld/%ld.jpg",(long)n,(long)angle];
    NSData *data=[NSData dataWithContentsOfFile:path(name)];
    return @{@"number":@(n),@"angle":@(angle),@"src":data?[data base64EncodedStringWithOptions:0]:@""};
}
