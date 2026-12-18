# Security control coverage and open assessment

**Incomplete. No security certification or vulnerability determination.** The scope was functional regression and defensive implementation. No penetration testing, vulnerability discovery, credential attacks, adversarial authorization checks, external dependency intelligence or third-party infrastructure tests were performed. Neither confirmed nor potential vulnerabilities were classified. Critical and high security counts are unknown.

## Control evidence

| Area | Classification | Scope |
| --- | --- | --- |
| Rate limiting | Control verified in a bounded fixture | 100 successful sequential reads, 101st limited, positive Retry-After with matching JSON seconds, second identity separately counted. Real authentication is outside that unit fixture. |
| Role middleware | Control verified for four allow decisions | Actual requirePermission invoked with viewer meeting join, member session creation, manager meeting management and organization administrator user management. No claims about denial, endpoint enforcement or resource ownership. |
| Account and file workflows | Functional evidence only | See integration results. A successful request, checksum, registration or refresh is not proof of security. |
| Authentication, session and token lifecycle, MFA, organization isolation | NOT TESTED for security | No assurance on invalidation, privilege boundaries or account isolation. |
| File and link authorization, Socket.IO rooms and remote control | NOT TESTED for security | No remote control authorization or cross-organization conclusion. |
| Destination rules, input validation, SQL injection, XSS, CSRF | NOT TESTED | No finding asserted. |
| CORS, headers, secrets, TLS, dependency advisories, audit logs and sensitive data | NOT TESTED | No production configuration or independent assessment completed. |

## Role and workflow matrix

P = positive permission middleware case only. F = normal fixture workflow in the suite, contingent on its recorded outcome. U = not tested. F does not verify a role restriction. Roles and resource relationships overlap. No cell grants authority.

| Persona | View | Create | Edit | Delete | Download | Share | Restore | Manage meetings | Participants | Desktop | Input |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Visitor | F sign-in | F registration | U | U | U | U | U | U | U | U | U |
| Member | U | P session | U | U | U | U | U | U | U | U | U |
| Viewer | P join | U | U | U | U | U | U | U | U | U | U |
| Manager | U | U | U | U | U | U | U | P | U | U | U |
| Organization administrator | U | U | P user management | U | U | U | U | U | U | U | U |
| Meeting host | F | F | F notes | U | F attendance | U | U | F end | F lobby | U | U |
| Participant | F | F chat | F notes | U | U | U | U | U | U | U | U |
| File owner | F | F | F version | F | F | F | F | U | U | U | U |
| Shared recipient | F | U | U | U | F | U | U | U | U | U | U |

## Policy change and release impact

The common sessions, organization and meetings budget is now keyed by authenticated account. A pre-authentication IP limiter reserves capacity until the request finishes and retains charges for requests without a verified identity. A verified request uses the account budget even if the subsequent operation fails. Each budget uses 100 requests per 15 minutes. This changes aggregate behavior for multiple accounts on one network. More successful aggregate traffic is possible. Concurrent requests still occupy IP slots while in flight. Counters remain process-local. A deployment review must address shared networks, multiple backend instances, capacity and legitimate concurrency. Other route budgets and role definitions were unchanged.

See backend/src/middleware/apiBudget.js, backend/src/server.js and the three route modules in QA_PHASE2_REMEDIATION_REPORT.md. Run node --test qa-phase2/budget.test.cjs. See REGRESSION_TEST_REPORT.md for the integration commands. Independent security review and approval of the policy change remain release gates.
