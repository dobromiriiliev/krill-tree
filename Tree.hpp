#pragma once
#include <algorithm>
#include <array>
#include <cstdint>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>
#include <queue>
#include <functional>
#include <numeric>
#include <stdexcept>
using namespace std;

namespace krill {
using Key=uint64_t;
constexpr int DAYS=30, MAXQ=7*DAYS;
constexpr int points[]={100,85,60,30,15,10};
// Little-endian base 32. 0 terminates the spelling. Inputs contain a-z only.
inline Key pack(const string &s) {
    Key k=0;
    for(auto i=s.rbegin(); i!=s.rend(); ++i) k=(k<<5)|(*i-96);
    return k;
}
inline string word(Key k) {
    string s;
    while(k){s+=char(96+(k&31));k>>=5;}
    return s;
}
inline int length(Key x){return x?(68-__builtin_clzll(x))/5:0;}
inline int last(Key k){return k?int(k>>((length(k)-1)*5)):0;}
inline Key drop(Key k,int i) {
    Key m=(1ULL<<(5*i))-1;
    return (k&m)|((k>>5)&~m);
}
inline Key plusS(Key k){return k|(19ULL<<(5*length(k)));}
inline Key stem(Key k,bool strict=false){
    int n=length(k);
    if(!strict && n>=4 && last(k)==19 && ((k>>(5*(n-2)))&31)!=19)
        return drop(k,n-1);
    return k;
}
inline int budget(int n,bool strict=false){return n<5?0:(!strict&&n>=8?2:1);}
// Bounded Levenshtein. Skip a common prefix and pay for a deletion,
// insertion or substitution. Transpositions require two operations.
inline int edits(Key a,Key b,int cap=2){
    if(a==b)return 0;
    if(cap==0 || abs(length(a)-length(b))>cap)return 9;
    int shift=5*(__builtin_ctzll(a^b)/5);
    a>>=shift; b>>=shift;
    if(!a || !b)return length(a|b);
    if(cap==1)return ((a>>5)==b || a==(b>>5) || (a>>5)==(b>>5))?1:9;
    int v=min({edits(a>>5,b,1),edits(a,b>>5,1),edits(a>>5,b>>5,1)});
    return v<9?v+1:9;
}
struct Answer {
    string label;
    Key raw;
    int q,tier,picks;
};
struct Prompt {int day, slot, total; string date, text;};
struct Form {Key key; vector<Answer> answers;};
struct Hit {
    const Answer *a=nullptr;
    int dist=10, tied=0, high=0, low=0;
    bool deep() const {return a && low>=85;}
    bool correction85() const {return a && dist>0 && tied==1 && low==85;}
    bool split() const {return a && low<85 && high>=85;}
};
struct Result {
    Key key=0;
    int deep=0, days=0, cost=0, all=0, direct=0, uncertain=0;
    int corrected=0, correctedDays=0;
    // Compare distinct prompts, dive breadth, then distance to the cluster.
    bool operator<(const Result &b)const{
        if(deep!=b.deep)return deep>b.deep;
        if(days!=b.days)return days>b.days;
        if(cost!=b.cost)return cost<b.cost;
        if(all!=b.all)return all>b.all;
        if(uncertain!=b.uncertain)return uncertain<b.uncertain;
        if(length(key)!=length(b.key))return length(key)<length(b.key);
        return word(key)<word(b.key);
    }
};
struct Best {
    size_t limit;
    priority_queue<Result> heap;
    explicit Best(size_t cap):limit(cap){}
    void add(const Result &r){
        if(heap.size()>=limit) {
            if(!(r<heap.top()))return;
            heap.pop();
        }
        heap.push(r);
    }
    vector<Result> list()const{
        vector<Result> out;
        auto h=heap;
        while(!h.empty()){out.push_back(h.top());h.pop();}
        reverse(out.begin(),out.end());
        return out;
    }
};
struct Scores {
    array<Hit,MAXQ> hits{};
    int slots[MAXQ],count=0;
    void reset(){
        while(count)hits[slots[--count]]={};
    }
    void add(const Form &f,int d,Key typed){
        for(auto &a:f.answers) {
            Hit &h=hits[a.q];
            int p=points[a.tier];
            if(!h.a) slots[count++]=a.q;
            if(d<h.dist || (d==h.dist && a.raw==typed && h.a->raw!=typed))
                h={&a,d,1,p,p};
            else if(d==h.dist && (h.a->raw==typed)==(a.raw==typed)){
                h.high=max(h.high,p); h.low=min(h.low,p); h.tied++;
                if(p<points[h.a->tier] || (p==points[h.a->tier] && (a.picks>h.a->picks || (a.picks==h.a->picks && a.label<h.a->label)))) h.a=&a;
            }
        }
    }
    Result finish(Key typed,int skip=0) const {
        Result r{typed};
        uint32_t days=0,correctionDays=0;
        for(int i=0;i<count;i++){
            int q=slots[i]; if(q<skip)continue;
            auto &h=hits[q];
            r.all++;
            if(h.deep()){
                ++r.deep;
                r.cost+=h.dist;
                days|=1u<<(q/7);
                if(!h.dist)++r.direct;
                if(h.correction85()){++r.corrected;correctionDays|=1u<<(q/7);}
            } else if(h.split())r.uncertain++;
        }
        r.days=__builtin_popcount(days);r.correctedDays=__builtin_popcount(correctionDays);
        return r;
    }
};
// Spelling trie. An exact state may consume one extra answer edge,
// emit one extra guess letter, or substitute one letter. A spent state
// can only take matching edges. Each node has a unique prefix.
struct Node {
    int parent, first=-1, next=-1, form=-1;
    int letter;
    Node(int p,int c):parent(p),letter(c){}
};
struct State {int node; bool spent;};
class Tree {
    vector<Node> trie{{-1,0}};
    vector<int> visits;
    int epoch=0;
    array<array<vector<State>,27>,11> scratch;
    Best allBest{1000}, fiveBest{40}, longBest{150}, seeds{13000};
    Best cleanBest{32},shortClean{24};
    Scores temp;
    vector<int> buckets, seen;
    struct Link {int id,next;};
    vector<Link> links;
    int stamp=0;
    unordered_set<Key> explored;
    bool strict;
    void indexForm(int id){
        int n=0;
        for(Key k=forms[id].key;k;k>>=5){
            int c=k&31, child=trie[n].first;
            while(child!=-1 && trie[child].letter!=c)child=trie[child].next;
            if(child<0){
                child=(int)trie.size();
                trie.emplace_back(n,c);trie.back().next=trie[n].first;
                trie[n].first=child;
            }
            n=child;
        }
        trie[n].form=id;
    }
    void keep(Key typed){
        ++tested;
        auto r=temp.finish(typed);
        allBest.add(r);
        if(length(typed)==5)fiveBest.add(r);
        if(length(typed)>=8)longBest.add(r);
        // The dedicated 85-point board excludes all ties and direct answers.
        if(r.corrected){
            Result exact85{typed,r.corrected,r.correctedDays};
            cleanBest.add(exact85);
            if(length(typed)==5)shortClean.add(exact85);
        }
    }
    void descend(const vector<State>& states,Key key,int n){
        // One prefix can arise through repeated-letter edits. A node's
        // unique exact prefix takes precedence over a spent path.
        ++epoch;
        int exact=-1;
        for(auto s:states)if(!s.spent){exact=s.node;visits[exact]=epoch;break;}
        bool regular=n>=5 && stem(key,strict)==key;
        bool plural=n>=4 && !strict && stem(plusS(key))==key;
        bool shortA=regular && n<=7,shortB=plural && n<=6;
        bool seed=(!strict && n>=7 && (regular||plural)) || (strict&&n>=8&&regular);
        bool score=shortA || shortB || seed;
        temp.reset();
        auto &branches=scratch[n];
        if(n<8)for(auto &b:branches)b.clear();
        // Exact endings and one extra answer letter at the end.
        if(exact>=0){
            int id=trie[exact].form;
            if(score && id>=0)temp.add(forms[id],0,key);
            for(int j=trie[exact].first;j>=0;j=trie[j].next){
                if(score && trie[j].form>=0){temp.add(forms[trie[j].form],1,key);visits[j]=epoch;}
                if(n==8)continue;
                for(int k=trie[j].first;k>=0;k=trie[k].next)
                    branches[trie[k].letter].push_back({k,true});
                for(int c=1;c<=26;c++)branches[c].push_back({j,c!=trie[j].letter});
            }
            if(n<8)for(int c=1;c<=26;c++)branches[c].push_back({exact,true});
        }
        for(auto s:states)if(s.spent && visits[s.node]!=epoch){
            visits[s.node]=epoch;
            auto &node=trie[s.node];
            if(score && node.form>=0)temp.add(forms[node.form],1,key);
            if(n<8)for(int j=node.first;j>=0;j=trie[j].next)
                branches[trie[j].letter].push_back({j,true});
        }
        if(temp.count){
            if(shortA)keep(key);
            if(shortB){
                // A written plural can win a normalized tie on an exact spelling.
                if(exact>=0 && trie[exact].form>=0){
                    auto &f=forms[trie[exact].form];
                    // Keep existing slot numbers while recomputing zero-cost matches.
                    Scores duplicates;
                    duplicates.add(f,0,plusS(key));
                    for(auto &a:f.answers)temp.hits[a.q]=duplicates.hits[a.q];
                }
                keep(plusS(key));
            }
            if(seed && temp.count>=2)seeds.add(temp.finish(regular&&n==8?key:(plural?plusS(key):key)));
        }
        if(n<8)for(int c=1;c<=26;c++)if(!branches[c].empty())
            descend(branches[c],key|(Key(c)<<(5*n)),n+1);
    }
    // Retrieve possible longer leaves by intersecting their depth-two
    // deletion trees. Hash collisions and false positives are checked by
    // bounded Levenshtein before scoring.
    template<class F> static void deleted(Key k,int radius,F emit){
        emit(k);
        int n=length(k);
        for(int i=0;i<n && radius;i++){
            if(i && ((k>>(5*i))&31)==((k>>(5*i-5))&31))continue;
            Key a=drop(k,i);emit(a);
            if(radius==2)for(int j=i;j<n-1;j++){
                if(j>i && ((a>>(5*j))&31)==((a>>(5*j-5))&31))continue;
                emit(drop(a,j));
            }
        }
    }
    int bucket(Key k)const{return int(((k*11400714819323198485ULL)>>24)&(buckets.size()-1));}
    void buildIndex(){
        size_t size=1;
        while(size<forms.size()*(strict?12:40))size*=2;
        buckets.assign(size,-1);
        links.reserve(forms.size()*(strict?10:45));seen.assign(forms.size(),0);
        for(int i=0;i<(int)forms.size();i++){
            auto &f=forms[i];
            deleted(f.key,strict?1:2,[&](Key a){
                int b=bucket(a);
                links.push_back({i,buckets[b]}); buckets[b]=(int)links.size()-1;
            });
        }
    }
    void expand(Key k){
        if(length(k)<8 || length(k)>10 || !explored.insert(k).second)return;
        match(k,temp);
        keep(k);
    }
    void refine(Key parent) {
        int n=length(parent);
        for(int i=0;i<=n;i++){
            Key mask=(1ULL<<(5*i))-1;
            if(i<n)expand(drop(parent,i));
            for(Key c=1;c<=26;c++){
                if(i<n)expand((parent&~(31ULL<<(5*i)))|(c<<(5*i)));
                if(n<10)expand((parent&mask)|(c<<(5*i))|((parent&~mask)<<5));
            }
        }
    }
public:
    vector<Prompt> prompts;
    vector<Form> forms;
    size_t tested=0,rows=0;
    explicit Tree(bool conservative=false):strict(conservative){}
    void insert(vector<Answer>& records){
        unordered_map<Key,int> ids;
        for(auto &a:records){
            Key k=stem(a.raw,strict);
            if(!k || length(k)>12)continue;
            auto [it,fresh]=ids.emplace(k,(int)forms.size());
            if(fresh) forms.push_back({k,{}});
            forms[it->second].answers.push_back(std::move(a));
        }
        records.clear();
    }
    void match(Key input,Scores& out){
        out.reset();
        Key key=stem(input,strict);
        int radius=budget(length(input),strict);
        if(buckets.empty()){
            for(auto &f:forms){
                int d=edits(key,f.key,radius);
                if(d<=radius)out.add(f,d,input);
            }
            return;
        }
        ++stamp;
        deleted(key,radius,[&](Key part){
            for(int i=buckets[bucket(part)];i>=0;i=links[i].next){
                int id=links[i].id;
                if(seen[id]==stamp)continue;
                seen[id]=stamp;
                auto &f=forms[id];
                int d=edits(key,f.key,radius);
                if(d<=radius)out.add(f,d,input);
            }
        });
    }
    void search(function<void(string)> progress=[](string){}){
        if(prompts.empty()||prompts.size()>MAXQ||prompts.size()%7)throw runtime_error("Incomplete dive set");
        progress("Growing the spelling tree");
        for(int i=0;i<(int)forms.size();i++)if(length(forms[i].key)<=9)indexForm(i);
        visits.resize(trie.size());
        descend({{0,false}},0,0);
        trie.clear();trie.shrink_to_fit();visits.clear();visits.shrink_to_fit();
        progress("Checking longer parent words");
        buildIndex();
        for(auto &r:seeds.list())expand(r.key);
        for(auto &f:forms){
            int n=length(f.key);
            if(n>=8 && n<=10)expand(f.key);
            if(n>=7 && n<=9 && !strict)expand(plusS(f.key));
        }
        for(int pass=0;pass<4;pass++){
            auto best=longBest.list();
            size_t before=explored.size();
            for(auto &p:best)refine(p.key);
            if(before==explored.size())break;
        }
        explored.clear();explored.rehash(0);
        if(allBest.heap.empty())throw runtime_error("No candidate words in these sheets.");
    }
    void compact(){
        vector<int>().swap(buckets);vector<int>().swap(seen);
        vector<Link>().swap(links);
    }
    vector<Result> clean()const{return cleanBest.list();}
    vector<Result> cleanFive()const{return shortClean.list();}
    vector<Result> best()const{return allBest.list();}
    vector<Result> five()const{return fiveBest.list();}
    vector<Result> longer()const{return longBest.list();}
};
}
