#pragma once
#include "Tree.hpp"
#include <tuple>

namespace krill {
// A recorded correction may involve a private alias outside the spelling model.
using Corrections=unordered_map<Key,unordered_set<Key>>;
using Estimates=unordered_map<Key,int>;
struct ParentResult {
    Key key=0;
    int reached=0, recorded=0, worst=0, total=0, supported=0, forecast=0;
    auto score() const {
        return make_tuple(reached,recorded,-worst,-total,supported,forecast,-length(key));
    }
};
inline int distanceTo(Key a,Key b){
    int row[13];
    iota(row,row+13,0);
    for(int i=1;a;++i,a>>=5){
        int prev=row[0];row[0]=i;
        int j=0;
        for(Key k=b;k;k>>=5){
            ++j;
            int next=min({prev+((a&31)!=(k&31)),row[j]+1,row[j-1]+1});
            prev=row[j];row[j]=next;
        }
    }
    return row[length(b)];
}
// Search typed spellings rather than the shortlist. At depth m a row contains
// distances from the current m-letter prefix to every prefix of one target.
// Its minimum bounds all completions. Rows pruned at distance > radius cannot
// become reachable again. Recorded exceptions are evaluated independently.
class ParentSearch {
    struct Row {
        Key target;
        int size;
        uint8_t cost[13];
    };
    array<vector<Row>,11> path;
    unordered_set<Key> excluded;
    const Corrections &history;
    const Estimates &forecast;
    const Corrections &predictions;
    bool strict;
    int cap;
    ParentResult best;

    void consider(ParentResult &r){
        if(!r.reached || r.reached<best.reached || excluded.count(r.key))return;
        auto it=forecast.find(r.key);
        if(it!=forecast.end())r.forecast=it->second;
        auto evidence=predictions.find(r.key);
        if(evidence!=predictions.end())
            for(Key k:evidence->second)r.supported+=excluded.count(k);
        if(r.score()>best.score() || (r.score()==best.score() && word(r.key)<word(best.key)))best=r;
    }
    void check(Key typed,int n){
        if(stem(typed,strict)!=(n==length(typed)?typed:drop(typed,n)))return;
        const int allowed=budget(length(typed),strict);
        ParentResult r{typed};
        for(const Row &row:path[n]){
            int d=row.cost[row.size];
            if(d>0 && d<=allowed){++r.reached;r.worst=max(r.worst,d);r.total+=d;}
        }
        consider(r);
    }
    void visit(Key prefix,int n,unsigned letters){
        if(n>=5)check(prefix,n);
        if(n>=4 && n<10 && !strict)check(plusS(prefix),n);
        if(n==10)return;
        while(letters){
            int c=__builtin_ctz(letters);letters&=letters-1;
            unsigned next=0;
            auto &children=path[n+1];children.clear();
            for(auto &old:path[n]){
                Row row{old.target,old.size,{}};
                int low=row.cost[0]=n+1;
                Key k=old.target;
                for(int j=1;j<=row.size;++j,k>>=5){
                    int v=min({old.cost[j]+1,row.cost[j-1]+1,old.cost[j-1]+int((k&31)!=c)});
                    row.cost[j]=v;low=min(low,v);
                }
                if(low>cap)continue;
                children.push_back(row);
                // With no remaining edits at least one next letter must match.
                if(low<cap)next=0x7fffffeu;
                else for(int j=0;j<row.size;j++)if(row.cost[j]==cap)
                    next|=1u<<((row.target>>(j*5))&31);
            }
            if(!children.empty() && (int)children.size()>=best.reached)
                visit(prefix|(Key(c)<<(n*5)),n+1,next);
        }
    }
public:
    ParentSearch(bool s,const Corrections &h,const Estimates &f,const Corrections &p):history(h),forecast(f),predictions(p),strict(s),cap(s?1:2){}
    ParentResult solve(const vector<Key> &words){
        best={};excluded.clear();
        for(auto &v:path){v.clear();v.reserve(words.size());}
        for(Key raw:words){
            if(!raw||length(raw)>12||!excluded.insert(raw).second)continue;
            Key k=stem(raw,strict);
            Row row{k,length(k),{}};
            iota(row.cost,row.cost+13,0);
            path[0].push_back(row);
        }
        if(excluded.size()<2)return {};
        auto scoreKnown=[&](Key w,const unordered_set<Key> *seen){
            if(!w || length(w)>10 || excluded.count(w))return;
            ParentResult r{w};
            for(Key target:excluded){
                int d=distanceTo(stem(w,strict),stem(target,strict));
                bool actual=seen&&seen->count(target);
                if(!actual&&(!d||d>budget(length(w),strict)))continue;
                r.reached++;r.recorded+=actual;
                r.worst=max(r.worst,d);r.total+=d;
            }
            consider(r);
        };
        for(auto &entry:history)scoreKnown(entry.first,&entry.second);
        for(auto &entry:forecast)scoreKnown(entry.first,nullptr);
        if(best.recorded!=(int)excluded.size())visit(0,0,0x7fffffeu);
        return best;
    }
};
}
