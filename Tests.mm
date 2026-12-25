#import "Analysis.h"
#include <random>
#include <iostream>
static int dp(const string &a,const string &b) {
    int dp[14][14]={};
    for(int i=0;i<=a.size();i++)for(int j=0;j<=b.size();j++){
        if(i==0||j==0)dp[i][j]=i+j;
        else dp[i][j]=min({dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]!=b[j-1])});
    }
    return dp[a.size()][b.size()];
}
int main(int argc,char **argv){
 @autoreleasepool {
    mt19937 rng(333);
    for(int i=0;i<50000;i++){
        string a(rng()%12+1,'a');
        for(char &c:a)c+=rng()%5;
        string b=a;
        for(int j=0;j<i%5;j++){
            int c=rng()%3;
            if(c==1&&b.size()<12)b.insert(rng()%(b.size()+1),1,'a'+rng()%5);
            else if(c==2&&b.size())b.erase(rng()%b.size(),1);
            else if(b.size())b[rng()%b.size()]='a'+rng()%5;
        }
        assert(min(3,edits(pack(a),pack(b)))==min(3,dp(a,b)));
    }
    assert(stem(pack("sonos"))==pack("sono"));
    assert(stem(pack("grass"))==pack("grass"));
    assert(normalize(@"The Maraná",false)==pack("marana"));
    assert(budget(4)==0 && budget(7)==1 && budget(8)==2 && budget(8,true)==1);
    Scores s;
    Form x{pack("mark"),{{"Mark",pack("mark"),0,1,80},{"Mark",pack("mark"),1,1,80}}};
    Form y{pack("mary"),{{"Mary",pack("mary"),0,2,0}}};
    s.add(x,1,pack("mars")); s.add(y,1,pack("mars"));
    assert(s.hits[0].split() && !s.hits[0].deep() && s.hits[1].deep());
    s.reset();s.add(x,1,pack("mary"));s.add(y,0,pack("mary"));
    assert(!s.hits[0].deep() && !s.hits[0].split());
    cerr<<"Passed 50,000 distance checks and tie, normalization and budget tests.\n";
    if(argc<2)return 0;
    folder=[NSString stringWithUTF8String:argv[1]];
    Engine e;
    bool strict=argc>2;auto result=e.run(cached(),strict,^(NSString *){});
    for(NSString *w in result[@"words"]){
        Key k=pack(str(w));
        NSDictionary *reported=result[@"words"][w];
        assert([details(*e.tree,k,strict) isEqual:reported]);
        string target=word(stem(k,strict));
        int cap=budget(length(k),strict);
        Scores ref;
        for(auto &f:e.tree->forms){
            if(abs(length(f.key)-(int)target.size())>cap)continue;
            int d=dp(target,word(f.key));
            if(d<=cap)ref.add(f,d,k);
        }
        auto summary=ref.finish(k);
        assert(summary.deep==[reported[@"deep"] intValue] && summary.cost==[reported[@"cost"] intValue]);
        for(int i=0;i<e.tree->prompts.size();i++){
            auto &hit=ref.hits[i];
            id v=reported[@"hits"][i];
            if(hit.a)assert([v[@"a"] isEqual:ns(hit.a->label)] && [v[@"d"] intValue]==hit.dist && [v[@"tie"] intValue]==hit.tied);
            else assert(v==NSNull.null);
        }
    }
    cerr<<"Verified "<<[result[@"words"] count]<<" words on "<<e.tree->prompts.size()<<" prompts by full dynamic programming.\n";
 }
}
