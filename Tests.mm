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
// Cross-check the prefix search against the entire one-edit neighborhood
// of each Strict target. This reference generates strings, with no pruning.
static ParentResult bruteStrict(const vector<Key> &targets){
    ParentResult best;
    auto score=[&](const string &s){
        if(s.size()<5||s.size()>10)return;
        Key k=pack(s);
        if(find(targets.begin(),targets.end(),k)!=targets.end())return;
        ParentResult r{k};
        for(Key t:targets)if(dp(s,word(t))==1){r.reached++;r.worst=1;r.total++;}
        if(r.reached&&(r.score()>best.score()||(r.score()==best.score()&&s<word(best.key))))best=r;
    };
    for(Key t:targets){
        string s=word(t);
        for(int i=0;i<=s.size();i++){
            if(i<s.size())score(string(s).erase(i,1));
            for(char c='a';c<='z';c++){
                score(string(s).insert(i,1,c));
                if(i<s.size()){string z=s;z[i]=c;score(z);}
            }
        }
    }
    return best;
}
static void checkParentSearch(){
    Key tonos=pack("tonos"),toro=pack("toro"),toho=pack("toho"),togo=pack("togo");
    vector<Key> targets{toro,toho,togo};
    Corrections history{{tonos,{toro,toho,togo}}};
    Estimates forecast{{tonos,8}};
    Corrections none;
    auto seen=ParentSearch(false,history,forecast,none).solve(targets);
    assert(seen.key==tonos&&seen.recorded==3&&seen.total==3);
    auto strict=ParentSearch(true,history,forecast,none).solve(targets);
    assert(strict.key==tonos&&strict.recorded==3&&strict.worst==2);
    auto local=ParentSearch(false,none,forecast,none).solve({pack("sonos"),pack("bonos"),pack("ronos")});
    assert(local.key==tonos&&local.recorded==0&&local.total==3&&local.reached==3);
    auto partial=ParentSearch(false,none,forecast,none).solve({pack("marandas"),tonos});
    assert(partial.reached==1&&partial.key!=tonos&&partial.key!=pack("marandas"));
    auto missing=ParentSearch(false,none,forecast,none).solve({pack("a"),pack("b")});
    assert(!missing.key);
    assert(!ParentSearch(true,none,forecast,none).solve({toro,toro}).key);
    vector<Key> far{pack("abcdzzgh"),pack("abcdyyij")};
    auto two=ParentSearch(false,none,forecast,none).solve(far);
    assert(two.reached==2&&two.worst==2&&two.total==4);
    assert(ParentSearch(true,none,forecast,none).solve(far).reached==1);
    mt19937 generator(13);
    for(int i=0;i<55;++i){
        vector<Key> sample;
        string root(5+generator()%6,'a');
        for(auto &c:root)c+=generator()%6;
        for(int j=0;j<4;++j){
            string s=root;
            s[generator()%s.size()]='a'+generator()%9;
            if(j==1)s.erase(generator()%s.size(),1);
            if(j==2)s.insert(generator()%s.size(),1,'z');
            if(i%2==1&&j==3)s=string(root.size(),'x');
            if(find(sample.begin(),sample.end(),pack(s))==sample.end())sample.push_back(pack(s));
        }
        ParentResult check=bruteStrict(sample);
        auto answer=ParentSearch(true,none,{},none).solve(sample);
        assert(check.key==answer.key&&check.reached==answer.reached);
        reverse(sample.begin(),sample.end());
        assert(answer.key==ParentSearch(true,none,{},none).solve(sample).key);
    }
    cerr<<"Shared parents, recorded aliases, two edits, partial matches and 55 exhaustive Strict comparisons passed.\n";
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
        assert(distanceTo(pack(a),pack(b))==dp(a,b));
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
    checkParentSearch();
    assert(!s.hits[0].correction85());
    Form tie{pack("marc"),{{"Marc",pack("marc"),0,1,0}}};
    s.reset();s.add(x,1,pack("mars"));s.add(tie,1,pack("mars"));
    assert(!s.hits[0].correction85()&&s.hits[1].correction85());
    assert(s.finish(pack("mars")).corrected==1);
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
