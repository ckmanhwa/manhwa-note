
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import { AppStatus, DeepReport, AppView, DatabaseSource } from './types';
import { generateDeepReport } from './services/geminiService';
import { Search, Loader2, FileWarning, BookText, Download, Globe, History, Database, ArrowRight, CheckCircle2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const App: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [report, setReport] = useState<DeepReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  
  const [view, setView] = useState<AppView>('SEARCH');
  
  // Load initial state from localStorage
  const [records, setRecords] = useState<DeepReport[]>(() => {
    const saved = localStorage.getItem('gwi_records');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [dbSources, setDbSources] = useState<DatabaseSource[]>(() => {
    const saved = localStorage.getItem('gwi_db_sources');
    // Pre-populate with high-authority book/manga research sources
    const defaultSources = [
      { name: 'Mangapedia', url: 'https://mangapedia.com', hostname: 'mangapedia.com' },
      { name: 'Wikipedia (JP)', url: 'https://ja.wikipedia.org', hostname: 'ja.wikipedia.org' },
      { name: 'Media Arts Database', url: 'https://mediaarts-db.artmuseums.go.jp', hostname: 'mediaarts-db.artmuseums.go.jp' },
      { name: 'Anime News Network', url: 'https://www.animenewsnetwork.com', hostname: 'www.animenewsnetwork.com' },
      { name: 'NDL Digital Collections', url: 'https://dl.ndl.go.jp', hostname: 'dl.ndl.go.jp' },
      { name: 'Comic Vine', url: 'https://comicvine.gamespot.com', hostname: 'comicvine.gamespot.com' }
    ];
    
    if (saved) {
      const parsed = JSON.parse(saved);
      // Merge saved with defaults to ensure defaults are always present
      const merged = [...defaultSources];
      parsed.forEach((s: DatabaseSource) => {
        if (!merged.some(m => m.hostname === s.hostname)) {
          merged.push(s);
        }
      });
      return merged;
    }
    return defaultSources;
  });

  // Sync state to localStorage
  useEffect(() => {
    localStorage.setItem('gwi_records', JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem('gwi_db_sources', JSON.stringify(dbSources));
  }, [dbSources]);

  // Toast handler
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchTerm.trim()) return;

    setStatus(AppStatus.LOADING);
    setError(null);
    setReport(null);
    setView('SEARCH');

    try {
      const data = await generateDeepReport(searchTerm);
      setReport(data);
      setStatus(AppStatus.SUCCESS);
      
      // Add to records
      setRecords(prev => [data, ...prev]);

      // Database registration logic - Accumulate investigated sources
      const newSourcesBatch: DatabaseSource[] = [];
      data.references.forEach(ref => {
        try {
          const urlObj = new URL(ref.url);
          const hostname = urlObj.hostname.toLowerCase();
          const origin = urlObj.origin; // Always use the representative root page
          
          // Filter internal/proxy system URLs
          const isSystemUrl = hostname.includes('vertexaisearch') || 
                            hostname.includes('google.com') || 
                            hostname.includes('gstatic.com') ||
                            hostname.includes('googleusercontent.com') ||
                            hostname.includes('googleapis.com');

          if (isSystemUrl) return;

          const isKnown = dbSources.some(s => s.hostname === hostname) || 
                          newSourcesBatch.some(s => s.hostname === hostname);
          
          if (!isKnown && hostname) {
            // Refined name extraction
            let cleanName = ref.title.split(/[-|—]/)[0].trim();
            // If the title is just a URL or too long, use the hostname as name
            if (cleanName.length > 30 || cleanName.length < 2 || cleanName.startsWith('http')) {
              cleanName = hostname.replace('www.', '');
            }

            newSourcesBatch.push({
              name: cleanName,
              url: origin,
              hostname: hostname
            });
          }
        } catch (e) {
          console.warn("Skipping invalid URL:", ref.url);
        }
      });

      if (newSourcesBatch.length > 0) {
        setDbSources(prev => [...prev, ...newSourcesBatch]);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || '데이터를 수집하는 중 오류가 발생했습니다.');
      setStatus(AppStatus.ERROR);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!report) return;
    
    const markdownContent = `---
Title: ${report.title}
Date: ${new Date(report.timestamp).toLocaleString()}
Institution: Global Webtoon Institute Research Lab
---

${report.content}

## References
${report.references.map(ref => `- [${ref.title}](${ref.url})`).join('\n')}

Generated by Global Webtoon Institute Research Lab.
`;
    
    const blob = new Blob([markdownContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${report.title.replace(/\s+/g, '_')}_Research_Report.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    setToast("아카이브 리포트(.md)가 다운로드되었습니다.");
  };

  const loadingMessages = [
    "Mangapedia 데이터 소스 연결 중...",
    "Wikipedia JP 정밀 분석 수행 중...",
    "전문 한국어 아카이브 번역 진행 중...",
    "캐릭터 서사 및 맥락 통합 중...",
    "심층 분석 리포트(Deep Note) 생성 완료 단계..."
  ];

  const [loadingStep, setLoadingStep] = useState(0);

  useEffect(() => {
    let interval: any;
    if (status === AppStatus.LOADING) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % loadingMessages.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [status]);

  const selectReportFromHistory = (histReport: DeepReport) => {
    setReport(histReport);
    setSearchTerm(histReport.title);
    setStatus(AppStatus.SUCCESS);
    setView('SEARCH');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout currentView={view} onViewChange={setView}>
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 text-white px-6 py-3 rounded-full shadow-2xl flex items-center space-x-3 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-bold tracking-tight">{toast}</span>
        </div>
      )}

      {view === 'SEARCH' && (
        <>
          <section className="bg-slate-50 border-b border-gray-200 py-16 md:py-24 no-print">
            <div className="max-w-4xl mx-auto px-4 text-center">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-slate-200 text-slate-800 text-[10px] font-bold uppercase tracking-widest mb-6">
                Senior Archive Intelligence
              </div>
              <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-6 serif-font">
                아카이브 심층 분석 노트 작성기
              </h1>
              <p className="text-slate-600 text-base md:text-lg mb-10 max-w-2xl mx-auto">
                작품명을 입력하십시오. 수석 아카이브 에디터가 Mangapedia와 Wikipedia의 
                방대한 데이터를 교차 검증하여 연구용 심층 분석 노트를 생성합니다.
              </p>

              <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="작품 제목을 입력하십시오 (예: 슬램덩크, 베르세르크)"
                  className="w-full px-6 py-4 rounded-xl border-2 border-slate-200 focus:border-slate-900 focus:ring-0 outline-none transition-all pr-16 text-lg"
                  disabled={status === AppStatus.LOADING}
                />
                <button
                  type="submit"
                  disabled={status === AppStatus.LOADING}
                  className="absolute right-2 top-2 bottom-2 px-4 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  <Search className="w-6 h-6" />
                </button>
              </form>
            </div>
          </section>

          <div className="max-w-5xl mx-auto px-4 py-12 min-h-[400px] report-container">
            {status === AppStatus.IDLE && (
              <div className="flex flex-col items-center justify-center text-slate-400 mt-10">
                <BookText className="w-16 h-16 mb-4 opacity-20" />
                <p className="text-sm font-medium italic">조사하고자 하는 작품명을 검색창에 입력해 주세요.</p>
              </div>
            )}

            {status === AppStatus.LOADING && (
              <div className="flex flex-col items-center justify-center py-20 space-y-6">
                <div className="relative">
                  <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-20 w-20"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 text-slate-900 animate-spin" />
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-slate-900 font-bold text-lg mb-1 animate-pulse">
                    데이터 마이닝 수행 중
                  </p>
                  <p className="text-slate-500 text-sm font-medium italic">
                    {loadingMessages[loadingStep]}
                  </p>
                </div>
              </div>
            )}

            {status === AppStatus.ERROR && (
              <div className="bg-red-50 border border-red-100 rounded-xl p-8 flex items-start space-x-4 max-w-2xl mx-auto">
                <div className="bg-red-100 p-2 rounded-lg">
                  <FileWarning className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-red-900 font-bold mb-1">데이터 분석 오류</h3>
                  <p className="text-red-700 text-sm">{error}</p>
                  <button onClick={() => handleSearch()} className="mt-4 text-xs font-bold text-red-900 uppercase tracking-wider underline hover:no-underline">재시도하기</button>
                </div>
              </div>
            )}

            {status === AppStatus.SUCCESS && report && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="flex items-center justify-between mb-8 border-b border-gray-100 pb-4 no-print">
                  <div className="text-xs font-bold text-slate-400 tracking-widest uppercase">
                    RESEARCH-ID: {new Date(report.timestamp).getTime().toString(36).toUpperCase()}
                  </div>
                  <div className="flex items-center">
                    <button 
                      onClick={handleDownloadMarkdown}
                      className="flex items-center space-x-2 px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg transition-all text-xs font-bold uppercase tracking-widest shadow-lg shadow-slate-200"
                      title="Download Research Data (MD)"
                    >
                      <Download className="w-4 h-4" />
                      <span>연구 리포트 다운로드</span>
                    </button>
                  </div>
                </div>

                <article className="prose prose-slate max-w-none prose-archive bg-white p-8 md:p-16 shadow-xl rounded-2xl border border-gray-100 ring-1 ring-slate-200">
                  <ReactMarkdown 
                    components={{
                      h1: ({node, ...props}) => <h1 className="text-3xl md:text-4xl mb-12 font-bold border-b-4 border-slate-900 pb-6 serif-font" {...props} />,
                      h2: ({node, ...props}) => <h2 className="text-2xl mt-16 mb-8 font-bold flex items-center bg-slate-100 px-6 py-3 rounded-lg border-l-8 border-slate-900 serif-font" {...props} />,
                      h3: ({node, ...props}) => <h3 className="text-xl mt-10 mb-6 font-bold border-b border-slate-200 pb-2 serif-font" {...props} />,
                      p: ({node, ...props}) => <p className="leading-relaxed text-slate-700 mb-6 text-lg" {...props} />,
                      blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-slate-300 pl-6 italic text-slate-500 my-8 bg-slate-50 py-4 rounded-r-lg" {...props} />,
                      ul: ({node, ...props}) => <ul className="list-none space-y-4 mb-8" {...props} />,
                      li: ({node, ...props}) => <li className="flex items-start"><span className="text-slate-900 mr-3 font-bold mt-1.5">•</span><div className="flex-1">{props.children}</div></li>,
                      a: ({node, ...props}) => <a className="text-blue-600 hover:underline font-bold" target="_blank" rel="noopener noreferrer" {...props} />
                    }}
                  >
                    {report.content}
                  </ReactMarkdown>

                  {/* Section 5: Verified Reference Links handled by UI logic */}
                  {report.references.length > 0 && (
                    <div className="mt-20 pt-10 border-t border-slate-100">
                      <h2 className="text-2xl mb-8 font-bold flex items-center bg-slate-100 px-6 py-3 rounded-lg border-l-8 border-slate-900 serif-font">
                        5. 🔗 Reference Links (Verified Sources)
                      </h2>
                      <p className="text-slate-500 text-sm mb-6 italic no-print">
                        본 리포트 작성에 참조된 공신력 있는 외부 데이터 소스들입니다. (Source Verification 완료)
                      </p>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {report.references.map((ref, idx) => (
                          <li key={idx} className="bg-slate-50 border border-slate-200 p-4 rounded-xl hover:border-slate-400 hover:bg-white transition-all shadow-sm group">
                            <a href={ref.url} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-4">
                              <div className="bg-white p-2.5 rounded-lg shadow-sm group-hover:bg-slate-900 group-hover:text-white transition-colors">
                                <Globe className="w-5 h-5 text-slate-600 group-hover:text-white" />
                              </div>
                              <div className="overflow-hidden">
                                <div className="text-sm font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">{ref.title}</div>
                                <div className="text-[10px] text-slate-400 font-bold truncate uppercase tracking-tighter mt-0.5">{new URL(ref.url).hostname}</div>
                              </div>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              </div>
            )}
          </div>
        </>
      )}

      {view === 'RECORDS' && (
        <section className="max-w-5xl mx-auto px-4 py-16">
          <div className="mb-10 flex items-center justify-between border-b border-slate-200 pb-6">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 serif-font">연구실적</h2>
              <p className="text-slate-500 mt-2">지금까지 수행된 모든 아카이브 조사 리포트 기록입니다.</p>
            </div>
            <div className="bg-slate-100 px-4 py-2 rounded-full text-xs font-bold text-slate-600">
              Total {records.length} Records
            </div>
          </div>

          {records.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <History className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-400 font-medium italic">아직 생성된 연구 기록이 없습니다.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {records.map((rec, idx) => (
                <div key={idx} className="bg-white border border-slate-200 p-6 rounded-xl hover:shadow-md transition-shadow group flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      {new Date(rec.timestamp).toLocaleString()}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {rec.title} 심층 분석 리포트
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">참고 소스: {rec.references.length}개 사이트 교차 검증</p>
                  </div>
                  <button 
                    onClick={() => selectReportFromHistory(rec)}
                    className="bg-slate-50 p-3 rounded-full hover:bg-slate-900 hover:text-white transition-all transform group-hover:translate-x-1"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {view === 'DATABASE' && (
        <section className="max-w-5xl mx-auto px-4 py-16">
          <div className="mb-10 border-b border-slate-200 pb-6">
            <h2 className="text-3xl font-bold text-slate-900 serif-font">데이터베이스 레지스트리</h2>
            <p className="text-slate-500 mt-2">연구에 활용되는 공식 및 도서/작품 전문 데이터 소스 목록입니다.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {dbSources.map((src, idx) => (
              <a 
                key={idx} 
                href={src.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-slate-900 hover:shadow-lg transition-all group flex flex-col h-full ring-1 ring-slate-100"
              >
                <div className="bg-slate-100 p-4 rounded-xl w-fit mb-4 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                  <Database className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-1">{src.name}</h3>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-tighter mb-4 truncate">{src.hostname}</p>
                <div className="mt-auto flex items-center text-xs font-bold text-blue-600 uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                  Visit Representative Page <ArrowRight className="w-3 h-3 ml-2" />
                </div>
              </a>
            ))}
            
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center opacity-60">
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
              </div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-tight">
                New specialized sources <br/> accumulate here via search
              </p>
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
};

export default App;
