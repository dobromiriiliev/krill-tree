#import "Archive.h"
#import "Parent.hpp"
// Keep complete answer labels. An initial "The " can be omitted.
// Never turn a year or an alphanumeric title into an unrelated short word.
static Key normalize(NSString *s,bool strict){
    if(![s canBeConvertedToEncoding:NSASCIIStringEncoding]){
        s=[s stringByFoldingWithOptions:NSDiacriticInsensitiveSearch|NSWidthInsensitiveSearch locale:nil];
    }
    const char *p=s.UTF8String;
    if(!p)return 0;
    if(!strncasecmp(p,"the ",4))p+=4;
    Key k=0;int n=0;
    for(;*p;p++){
        unsigned char c=*p;
        if(c>=128){
            if(c==0xe2 && (unsigned char)p[1]==0x80 && (unsigned char)p[2]>=0x80 && (unsigned char)p[2]<=0xbf){p+=2;continue;}
            return 0;
        }
        if(isdigit(c))return 0;
        if(!isalpha(c))continue;
        if(n==12){
            if(!strict && tolower(c)=='s' && last(k)!=19 && !p[1])return k;
            return 0;
        }
        k|=(Key(tolower(c)-96)<<(5*n++));
    }
    return k;
}
static void readData(Tree &t,NSArray *days,bool strict,Notify notify){
    vector<Answer> pool;
    for(NSDictionary *d in days){
        @autoreleasepool {
            notify([NSString stringWithFormat:@"Reading dive #%@",d[@"day"]]);
            for(NSDictionary *p in sheets(d,NO)){
                int q=(int)t.prompts.size();
                t.prompts.push_back({[d[@"day"] intValue],[p[@"i"] intValue],[p[@"total"] intValue],str(d[@"date"]),str(p[@"text"])});
                t.rows+=[p[@"answers"] count];
                for(NSArray *a in p[@"answers"]){
                    Key raw=normalize(a[0],strict);
                    if(!raw)continue;
                    int picks=a.count>2 && [a[2] isKindOfClass:NSNumber.class]?[a[2] intValue]:0;
                    pool.push_back({str(a[0]),raw,q,[a[1] intValue],picks});
                }
            }
        }
    }
    t.insert(pool);
}
static NSDictionary *details(Tree &t,Key wordKey,bool strict){
    Scores s;t.match(wordKey,s);
    Result r=s.finish(wordKey);
    NSMutableArray *hits=[NSMutableArray array];
    for(int i=0;i<(int)t.prompts.size();i++){
        auto &h=s.hits[i];
        if(!h.a){[hits addObject:NSNull.null];continue;}
        [hits addObject:@{@"a":ns(h.a->label),@"stem":ns(word(stem(h.a->raw,strict))),@"d":@(h.dist),@"p":@(points[h.a->tier]),
                          @"tie":@(h.tied),@"split":@(h.split()),@"exact":@(wordKey==h.a->raw)}];
    }
    return @{@"word":ns(word(wordKey)),@"stem":ns(word(stem(wordKey,strict))),@"hits":hits,
             @"deep":@(r.deep),@"cost":@(r.cost),@"days":@(r.days),@"all":@(r.all),@"direct":@(r.direct),@"split":@(r.uncertain)};
}
// Compare the same shortlist across all prompts. Exclude exact and normalized
// matches, other tiers, and ties for first place from the primary count.
static NSArray *deepCutList(Tree &tree,NSDictionary *report){
    NSMutableOrderedSet *words=[NSMutableOrderedSet orderedSet];
    for(NSArray *profile in report[@"profiles"])[words addObject:profile[0]];
    [words addObjectsFromArray:[report[@"words"] allKeys]];
    NSMutableArray *out=[NSMutableArray array];
    Scores scores;
    for(NSString *name in words){
        Key k=pack(str(name));tree.match(k,scores);
        int sole=0,ties=0;
        NSMutableOrderedSet *answers=[NSMutableOrderedSet orderedSet];
        unsigned days=0;
        for(int i=0;i<scores.count;i++){
            int q=scores.slots[i];
            const auto &h=scores.hits[q];
            if(h.dist==0 || h.low!=85 || h.high!=85)continue;
            if(!h.correction85()){++ties;continue;}
            ++sole;days|=1u<<(q/7);
            NSString *label=ns(h.a->label).lowercaseString;
            if(regex(label,@"^[a-z]{1,12}$"))[answers addObject:label];
        }
        [out addObject:@{@"word":name,@"hits":@(sole),@"answers":answers.array,@"ties":@(ties),@"days":@(__builtin_popcount(days))}];
    }
    return out;
}
static NSDictionary *report(Tree &t,bool strict){
    NSMutableArray *qs=[NSMutableArray array];
    for(auto &p:t.prompts)[qs addObject:@{@"day":@(p.day),@"date":ns(p.date),@"text":ns(p.text),@"size":@(p.total),@"slot":@(p.slot)}];
    NSMutableDictionary *words=[NSMutableDictionary dictionary];
    auto add=[&](Key k){
        NSString *w=ns(word(k));if(!words[w])words[w]=details(t,k,strict);
        return w;
    };
    auto list=[&](const vector<Result>& ranks){
        NSMutableArray *out=[NSMutableArray array];
        for(auto &r:ranks){
            if(out.count>=12)break;
            NSString *w=add(r.key);
            ensure([words[w][@"deep"] intValue]==r.deep && [words[w][@"cost"] intValue]==r.cost,@"The two search passes disagreed. Please refresh.");
            [out addObject:w];
        }
        return out;
    };
    auto best=t.best();
    NSArray *rank=list(best), *five=list(t.five()), *longer=list(t.longer());
    for(string w:{"bonos","ronos","sonos","james","tonos","toros","tonas","tunos"})add(pack(w));
    // Greedily cover new prompts with two alternatives. Never count a prompt twice.
    vector<bool> used(t.prompts.size(),false);
    NSMutableArray *combo=[NSMutableArray array];
    for(int step=0;step<3;step++){
        int gain=0;Key k=0;
        Scores s;
        for(auto &r:best){
            if(r.deep<=gain)break;
            t.match(r.key,s);
            int count=0;
            for(int i=0;i<s.count;i++){int q=s.slots[i];if(!used[q]&&s.hits[q].deep())++count;}
            if(count>gain){gain=count;k=r.key;}
            if(!step)break;
        }
        if(!k)break;
        t.match(k,s);
        for(int q=0;q<(int)used.size();q++)if(s.hits[q].deep())used[q]=true;
        [combo addObject:@{@"word":add(k),@"gain":@(gain)}];
    }
    // For the cluster map, keep prompt-level hit vectors. Minimize the
    // display payload by computing full matches only for the selected word.
    NSMutableArray *profiles=[NSMutableArray array];
    NSMutableSet *included=[NSMutableSet set];
    auto profilesFor=[&](const vector<Result> &ranks,size_t n,bool corrections=false){
        Scores sample;
        for(size_t i=0;i<min(n,ranks.size());++i){
            auto &r=ranks[i];NSString *label=ns(word(r.key));
            if([included containsObject:label])continue;
            [included addObject:label];
            t.match(r.key,sample);
            string hitMask;
            for(int q=0;q<(int)t.prompts.size();q++)hitMask+=sample.hits[q].deep()?'1':'0';
            ensure((corrections?sample.finish(r.key).corrected:count(hitMask.begin(),hitMask.end(),'1'))==r.deep,@"Cluster vectors failed validation.");
            [profiles addObject:@[label,ns(hitMask)]];
        }
    };
    profilesFor(best,160);profilesFor(t.five(),35);profilesFor(t.longer(),35);
    profilesFor(t.clean(),32,true);profilesFor(t.cleanFive(),24,true);
    NSDictionary *summary=@{@"profiles":profiles,@"q":qs,@"tested":@(t.tested),@"rows":@(t.rows),@"words":words,@"rank":rank,@"five":five,@"longer":longer,@"combo":combo,@"strict":@(strict)};
    NSMutableDictionary *complete=[summary mutableCopy];
    complete[@"deepCuts"]=deepCutList(t,summary);
    return complete;
}
static uint64_t fingerprint(NSArray *days,bool strict){
    uint64_t k=111+strict;
    for(NSDictionary *d in days)for(NSString *file in parts(d))
        for(unsigned char c:str(file)){k^=c;k*=1099511628211ULL;}
    return k;
}
class Engine {
public:
    unique_ptr<Tree> tree;
    uint64_t loaded=0;
    Estimates forecast;
    Corrections predictions;
    NSDictionary *parent(NSArray *labels,NSArray *pairs,bool strict){
        vector<Key> targets;
        Corrections observed;
        for(NSString *w in labels)targets.push_back(pack(str(w)));
        for(NSArray *pair in pairs)observed[pack(str(pair[0]))].insert(pack(str(pair[1])));
        auto best=ParentSearch(strict,observed,forecast,predictions).solve(targets);
        if(!best.key)return @{};
        NSMutableArray *edges=[NSMutableArray array];
        for(Key target:targets){
            int d=distanceTo(stem(best.key,strict),stem(target,strict));
            bool seen=observed[best.key].count(target);
            [edges addObject:@{@"word":ns(word(target)),@"distance":@(d),@"seen":@(seen),
                @"fits":@(d>0&&d<=budget(length(best.key),strict))}];
        }
        return @{@"root":details(*tree,best.key,strict),@"edges":edges,@"count":@(best.reached),@"recorded":@(best.recorded)};
    }
    NSDictionary *run(NSArray *days,bool strict,Notify notify,BOOL force=NO){
        ensure(days.count>0,@"No answer files available yet. Refresh when online.");
        auto sig=fingerprint(days,strict);
        NSString *file=[NSString stringWithFormat:@"report-v6-%llx.json",sig];
        NSDictionary *r=force?nil:load(file);
        if(![r isKindOfClass:NSDictionary.class] || !r[@"words"] || ![r[@"deepCuts"] firstObject][@"answers"] || [r[@"q"] count]!=7*days.count)r=nil;
        if(!tree || loaded!=sig){
            tree.reset();
            auto next=make_unique<Tree>(strict);
            readData(*next,days,strict,notify);
            if(!r){
                next->search([&](string s){notify(ns(s));});
                r=report(*next,strict);
                save(file,encoded(r));
            }
            next->compact();
            forecast.clear();predictions.clear();
            for(NSDictionary *item in r[@"deepCuts"]){
                Key k=pack(str(item[@"word"]));forecast[k]=[item[@"hits"] intValue];
                for(NSString *a in item[@"answers"])predictions[k].insert(pack(str(a)));
            }
            loaded=sig;
            tree=std::move(next);
        }else if(!r){
            tree.reset();
            return run(days,strict,notify,YES);
        }
        return r;
    }
};
