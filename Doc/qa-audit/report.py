import csv,json,re,math,collections
from pathlib import Path
q=Path('qa-audit')
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def load(n):return json.loads(read(q/n))
features=list(csv.DictReader(read('qa-output/Master-checklist.csv').splitlines()))
routes=load('routes.json')
runs=[load('first-checks.json'),load('checks.json')]
metrics=[[json.loads(s) for s in read(q/(p+'metrics.ndjson')).splitlines()] for p in ['first-','']]
out=[]
a=out.append
def table(header,rows):
 a('| '+' | '.join(header.split('/'))+' |')
 a('|'+'---|'*len(header.split('/')))
 for row in rows:a('| '+' | '.join(str(x).replace('|','\\|').replace('\n',' ') for x in row)+' |')
 a('')
def title(s):a('\n## '+s+'\n')
def stat(ms):
 t=sorted(x['ms'] for x in ms)
 return [len(t)]+([t[math.ceil(len(t)*f)-1] for f in [.5,.95,1]] if t else ['-']*3)
def pkg(folder):
 p=json.loads(read(folder+'/package.json'))
 lock=Path(folder+'/package-lock.json')
 d=json.loads(read(lock)).get('packages',{}) if lock.exists() else {}
 return ', '.join(k+' '+d.get('node_modules/'+k,{}).get('version',v) for k,v in {**p.get('dependencies',{}),**p.get('devDependencies',{})}.items())
failed=set('A09 A10 A11 D11 B33'.split())
passed=set('A01 A02 A03 A05 A08 A13 A14 A15 B01 B02 B03 B04 B05 B06 B07 B08 B09 B10 B11 B14 B15 B17 B18 B20 B21 B22 B23 B25 B26 B27 B28 B29 B32 B34 B35 C01 C02 C03 C04 C06 C07 C08 C09 C10 C11 C12 C13 C14 C15 C16 D01 D02 D03 D04 D05 D06 D08 D09 D10 D12 D13 D14 D15 D16 D17 D18 E01 E02 E03 E04 E05 E06 E07 E10 E11 E13 E15 E16 E17 E18 E19 F01 F02'.split())
assert len(features)==115 and not passed&failed and passed|failed <= {r['ID'] for r in features}
n=sum(map(len,runs))+12
bad=sum(not t['ok'] for run in runs for t in run)+4
untested=len(features)-len(passed)-len(failed)
a('# RemoteConnect local QA and security coverage report\n\n17 December 2026 | Windows | Local fixtures only')
title('Executive Summary')
a("""**Hold release.** Four toolbar clicks produced no action. A multi-user workflow sharing one client address stopped when the API enforced its request budget. The second run used a different test quota. Neither run demonstrates a working physical remote desktop. Security testing was outside the work performed.

Counts use product checklist rows, including overlapping requirements and release gates. A pass means at least one named local behavior worked, sometimes with simulated inputs. It does not certify the whole feature. A failure takes precedence across attempts. Tests count individual assertions, including repeated execution in both integration runs, six toolbar checks, five unit cases and one renderer smoke. HTTP requests are separate observations.
""")
table('Metric/Result',[('Total features discovered',len(features)),('Features tested',len(passed|failed)),('Features passed',len(passed)),('Features failed',len(failed)),('Total tests executed',n),('Tests passed',n-bad),('Tests failed',bad),*[(x+' vulnerabilities','Unassessed') for x in ['Critical','High','Medium','Low']],('Performance issues','One quota interruption, no latency target evaluated'),('Untested areas',str(untested)+' rows without credited tests, plus partial coverage within tested rows')])
title('Project Architecture Overview')
a("""The React application starts in frontend/src/index.js and App.jsx. Express in backend/src/server.js serves the API and attaches Socket.IO. Routes coordinate MySQL persistence, upload storage and meeting state. Eight SQL migrations form the local fixture schema. Redis is optional in this setup. WebRTC handles peer media, with signaling.service.js handling room events. The file transfer and encryption services are separate modules. Desktop entry points include desktop/src/main.js and desktop/windows/main.cjs. Deployment inputs include docker-compose.yml, compose.production.yml, infrastructure, DEPLOYMENT.md and STAGING.md.

The audit covered selected source paths, the existing compiled UI and the first-party checklist. This is not a line-by-line review. External integrations include mail, identity provider sign-in, media traversal and summary generation. No live providers, scheduled worker execution or distributed services were validated.""")
title('Technology Stack')
a('Node 24.12.0, npm 11.6.2, Python 3.13.5, MySQL 8.0.39. Direct dependencies below use lockfile versions where present and package ranges otherwise.\n')
for folder in ['frontend','backend','desktop','desktop/windows']:
 if Path(folder+'/package.json').exists():a('**'+folder+'**  \n'+pkg(folder)+'\n')
env=set()
for d in ['backend/src','frontend/src','desktop/src','desktop/windows']:
 for f in Path(d).rglob('*'):
  if f.suffix in ['.js','.jsx','.cjs'] and not {'node_modules','renderer','dist'}&set(f.parts):env.update(re.findall(r'process\.env\.([A-Z][A-Z0-9_]+)',read(f)))
a('Direct environment references in source, names only. Dynamic lookups may be absent.\n\n'+', '.join(sorted(env)))
title('Feature Inventory')
a('The final column preserves prior project notes from qa-output/Master-checklist.csv for context only. Results in the third column refer to this audit. Native Android and iOS are excluded. Mobile web remains in scope. “Open” includes absent, untested and insufficiently evidenced workflows.\n')
table('ID/Feature/This audit/Prior project note',[(r['ID'],r['Checklist item'],'Fail' if r['ID'] in failed else 'Local pass' if r['ID'] in passed else 'Open',r['Evidence and remaining limitations']) for r in features])
title('Functional QA Results')
a("""The integrated suite used synthetic accounts, a local mailbox, database assertions and the compiled React client. Checks covered registration, recovery, organization changes, plan request and withdrawal, messages and file versions. UI cases included missing start time, retrying meeting entry, admission after decline, duplicate vote prevention, conflict handling for notes, persisted chat, recording controls and return navigation. Numbers below refer to one-based assertion positions in the first run.

* 1–34 cover setup, account and organization actions plus concurrent reads.
* 35–77 cover devices, contacts, conversations and receipts.
* 78–122 cover files, sharing, recovery and content comparisons.
* 123–168 cover session codes, chat, meeting signaling, storage and breakout metadata.
* 169–196 cover navigation, file drop, search, preview, favorites and scheduling.
* 197–245 cover two-user meeting UI and password retry. Assertion 246 interrupted the run.

Support dashboard coverage means rendering. Breakouts and webinar coverage means metadata only. Calendar coverage means generating a file. Document coverage means persisted notes and draft conflicts. Meeting recording, captions, blur and playback use test doubles. Cloud recording coverage means local server storage. Search coverage is scoped to the meeting chat. Subscription coverage ends at plan requests.""")
title('Remote Connectivity Test Results')
a("""Local checks included session creation, joining by generated code, support message delivery and the end API. Meeting socket admission, transport loss and rejoin, explicit leave persistence and return were exercised. These checks concern signaling. No physical display frames, host input, computer sound, remote clipboard synchronization, monitor switching or peer file bytes were verified. No unattended workflow was evidenced. A successful callback does not establish a quality change on the wire.

Socket leave was tested independently of the unexercised HTTP leave route. No conclusions on DNS, certificates, timeout deadlines, unreachable hosts, malformed upstream replies, full connection cleanup, sustained concurrent desktops, reconnection across networks, latency or endpoint trust. These require a separate controlled environment.""")
title('API Testing Results')
a('Static method declarations and normalized request observations. Parameter patterns are grouped by route. A hit includes rejected requests and does not imply contract coverage. Dynamic registrations may be missed. Status counts include UI traffic. A and B denote default and extended test quota.\n')
def codes(rows):return ', '.join(str(k)+' x '+str(v) for k,v in sorted(collections.Counter(x['status'] for x in rows).items())) or 'No hit'
for i,ms in enumerate(metrics):
 a('Run '+'AB'[i]+' matched '+str(sum(any(x['method']==m and x['route']==p for x in ms) for m,p,_ in routes))+' of '+str(len(routes))+' declarations. All responses included '+codes(ms)+'.\n')
table('Method/Pattern/Source/A/B',[(m,p,src,*[codes([x for x in ms if x['method']==m and x['route']==p]) for ms in metrics]) for m,p,src in routes])
a('Method permutations, content types, size limits, independent validation, negative cases and concurrency were not exhaustively checked for each endpoint. OPTIONS and unmatched traffic appear as other in metrics. Raw request bodies and URLs are not retained in metrics.')


title('Authentication and Authorization Audit')
a('Functional observations include bcrypt fixture comparison, token refresh response fields, redirect to sign-in, role updates, saved audit entries and email verification. JWT, membership and role middleware are part of the architecture. These observations do not establish security properties, invalidation guarantees or access isolation.')
title('OWASP Security Audit')
a('Scope limited to documenting existing controls. Express configures Helmet, CORS, body limits and request quotas. Security effectiveness was not evaluated. No penetration testing, vulnerability discovery, credential testing or exploit simulation was performed. Access control, cryptography, injection, design, configuration, dependencies, identity, software integrity, monitoring and remote destination handling all remain unassessed. No secrets review or independent production assessment was completed.')
title('Frontend QA Results')
a('Pages inventoried under frontend/src/pages include Register, Login, Dashboard, Conversations, FileManager, JoinMeeting, Meeting, RemoteConnect and RemoteSession. The integrated UI used jsdom. The toolbar test transpiled the current JSX and rendered it independently in React. It checks DOM changes and callback delivery without CSS layout. The High option was clicked programmatically. Native dragging, browser rendering, touch, keyboard traversal, assistive technology and responsive breakpoints remain open. The Windows renderer smoke does not launch Electron.')
title('Performance and Reliability Results')
a('Server-side request start to response finish in milliseconds using nearest ranks. Includes request logging overhead, preflight and failed responses. RSS is the highest sampled process footprint. CPU is cumulative process time since preload. No external network, browser rendering or database profiling is represented.\n')
table('Run/Responses/p50/p95/Max/Peak RSS MiB/CPU ms/Three parallel reads ms', [('AB'[i],*stat(ms),round(max(x['rss'] for x in ms)/1048576,1),ms[-1]['cpuMs'],load(p+'burst.json')['ms']) for i,(p,ms) in enumerate(zip(['first-',''],metrics))])
a('Slowest observed route maxima in run B, including startup and cold requests.\n')
table('Method/Route/Count/p50/p95/Max',sorted([(m,p,*stat([x for x in metrics[1] if x['method']==m and x['route']==p])) for m,p,_ in routes],key=lambda r:float(r[-1]) if r[-1]!='-' else 0,reverse=True)[:5])
a('Run B logged MySQL warning MY-010068 about the local fixture CA certificate. Production TLS was not assessed. The parallel reads checked three empty responses. No saturation, soak, memory trend, production throughput, browser load time, large data volume or service-level conclusion follows.')
title('Automated Test Results')
table('Suite/Executed/Pass/Fail',[('Calendar',3,3,0),('Transcript',2,2,0),('Renderer',1,1,0),('Remote toolbar',6,2,4),*[(label,len(run),sum(t['ok'] for t in run),sum(not t['ok'] for t in run)) for label,run in zip(['Integration A','Integration B'],runs)]])
a(r"""Reproduction commands from the project root in PowerShell. Use a fresh audit data directory for each integration run. Keep qa-output/build, qa-output/dom.cjs and qa-output/resume.cjs available. The harness copies the existing assets, inserts the drop and concurrent read cases and binds the test API to loopback. Do not reuse an application database. Archive metrics and sanitized checks before repeating. Run B uses an in-memory test-only replacement of the first shared max setting from 100 to 300. Production files remain unchanged.

~~~powershell
node --test qa-output/calendar.test.mjs; if($LASTEXITCODE){exit 1}; node qa-output/renderer-smoke.cjs; if($LASTEXITCODE){exit 1}; Set-Location frontend; $env:CI='true'; npm.cmd test -- --watchAll=false --runInBand
Set-Location ..
node qa-audit/toolbar.cjs
if(Test-Path qa-audit/db){throw 'db exists'}
& 'C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqld.exe' --no-defaults --initialize-insecure --console "--datadir=$PWD/qa-audit/db" *> $null; if($LASTEXITCODE){exit 1}
node qa-audit/run-local.cjs *> qa-audit/run.log; exit $LASTEXITCODE
~~~

Run B in a separate shell after the same fresh initialization

~~~powershell
$env:QA_EXTENDED='1'; node qa-audit/run-local.cjs *> qa-audit/run.log; exit $LASTEXITCODE
~~~

Export checks in a new shell after each run. Prefix the first run files with first- before repeating. Then generate this report.

~~~powershell
node -e "const fs=require('fs');let r=require('./qa-audit/results.json');fs.writeFileSync('qa-audit/checks.json',JSON.stringify(r.map(({name,ok})=>({name:/^(GET|POST|PUT|PATCH|DELETE) /.test(name)?name.split(' ')[0]+' API check':name,ok})),null,2))"
python qa-audit/report.py
~~~

Source inspection used PowerShell file listings, Select-String, Get-Content, Import-Csv and Python route extraction. The commands above describe material test execution. Repeated diagnostic and inspection commands are excluded from totals.""")
title('Confirmed Security Vulnerabilities')
a('No vulnerability determination was made. Severity counts cannot be inferred from product QA.')
title('Functional Bugs')
def finding(id,name,level,cat,file,feature,status,evidence,steps,expected,actual,impact,fix,verification):
 a('### ['+id+'] '+name+'\n')
 for k,v in zip(['Severity','Category','Affected file','Affected feature','Status','Evidence','Reproduction steps','Expected result','Actual result','Impact','Recommended fix','Verification'],[level,cat,file,feature,status,evidence,steps,expected,actual,impact,fix,verification]):a('**'+k+':** '+v+'  ')
 a('')
for j,(name,feature,target) in enumerate([('Monitors','A10','display selection'),('Clipboard','A09','clipboard controls'),('Files','D11','a peer file transfer dialog'),('Quality','A11','the quality menu')]):
 finding('UI-0'+str(j+1),name+' click has no action','MEDIUM','Interaction','frontend/src/components/Remote/Toolbar.jsx lines 57-68',feature,'Confirmed component behavior','Empty click body and failed toolbar.cjs case '+str(j+1),'Run node qa-audit/toolbar.cjs and activate '+name+' in the connected fixture.','Open '+target+' or explain why the action is unavailable.','No DOM mutation or callback.'+(' CSS offers hover access and High dispatches correctly.' if j==3 else ''),'Users cannot reach '+target+' by clicking this button.','Use a keyboard-operable toggle with expanded state.' if j==3 else 'Connect the button to a supported action or disable it with a reason.','Reproduced locally. No fix applied. Verify in a real session before release.')
finding('REL-01','Shared request budget interrupts the integrated workflow','MEDIUM','Reliability','backend/src/server.js lines 60-62 and 94-96','B33 and dashboard refresh','Confirmed test interruption, production frequency unknown','first-metrics.ndjson contains eight HTTP 429 responses. first-checks.json ends with failure 246.','Run A from a clean fixture with the default quota and let the two-user meeting flow finish.','Recording library remains available during the supported workflow.','Requests for meeting tools, breakouts, lists and recordings hit the shared 100 per 15 minute limit.','The test stopped before later assertions. Users sharing one address may see interrupted refreshes.','Measure actual client polling and duplicate refreshes, handle retry delays, and budget test scenarios separately. Keep production limits unchanged pending review.','Run B completed all 295 assertions including recording retrieval, file recovery, resumed download equality, meeting end, password reset and local identity gateway sign-in. Changing the fixture budget is not a production fix.')
title('Potential Risks')
a('Real-device remote control and media quality are release blockers without acceptance evidence. The historical inventory lists unattended access as missing. Platform packaging is still unverified. These are coverage and delivery risks, not confirmed security findings.')
title('Failed Tests')
a('UI-01 through UI-04 failed once each. Integration failures appear below. The eight HTTP 429 responses in A correspond to one failed assertion.\n')
table('Run/Assertion/Name',[('AB'[i],j,t['name']) for i,r in enumerate(runs) for j,t in enumerate(r,1) if not t['ok']])
title('Passed Tests')
a('Calendar conversion, alarms and escaping, transcript matching and cue encoding, renderer smoke, High and Disconnect callbacks passed. See qa-audit/first-checks.json and checks.json for ordered assertion outcomes. API labels are generalized to avoid retaining identifiers. See the API matrix for normalized request evidence.')
title('Untested Features and Limitations')
a('Open rows above have no credited pass or failure. No systematic all-field boundaries, malformed data, every button, duplicate submission, browser console audit, network shaping, service restart, provider delivery, production deployment, signed installer, native platform launch, live security assessment or full source coverage. Existing compiled assets were reused without a clean rebuild or source equivalence proof. Synthetic media and file events do not demonstrate device interoperability. No external systems were targeted.')
title('Remediation Recommendations')
a('1. Resolve toolbar interactions and document supported host capabilities. Repeat component tests and two-device acceptance.\n2. Repeat the integrated workflow with normal quotas and verify recovery after throttling.\n3. Validate real media, browser accessibility, installers, deployment and recovery in a controlled release environment.\n4. Obtain an independent security assessment before approval.')
title('Files Modified During Audit')
a('Added QA_SECURITY_AUDIT_REPORT.md and qa-audit/{routes.json, observe.cjs, run-local.cjs, toolbar.cjs, report.py, first-checks.json, checks.json, first-metrics.ndjson, metrics.ndjson, first-burst.json, burst.json}. Temporary fixture databases, copied assets, uploads, harness copies and raw logs are disposable. No application code, authentication, schema, deployment or existing test file was edited.')
title('Final Risk Assessment')
a('High release uncertainty due to missing real remote operation evidence, failed controls and interrupted default workflow. Security risk remains undetermined.')
title('Production Readiness Assessment')
a('**No-go.** Require a clean default-settings run, working control paths, supported device and platform evidence, provider validation and independent security sign-off.')
Path('QA_SECURITY_AUDIT_REPORT.md').write_text('\n'.join(out)+'\n',encoding='utf-8')
print(n,n-bad,bad,len(passed),untested)



