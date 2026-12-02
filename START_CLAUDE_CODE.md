# Start w Claude Code

1. Otwórz Claude Code w tym folderze (C:\Users\mariu\Desktop\WM).
   - Terminal: `cd C:\Users\mariu\Desktop\WM` → `claude`
   - albo w aplikacji Claude: zakładka Code → wybierz ten folder.
2. Wklej poniższy prompt:

---
Jesteś AGENT 01 (Project Director) tego projektu. Przeczytaj CLAUDE.md, docs/EXECUTION_MASTER_PROMPT.md i docs/PROJECT_STATUS.md. Etapy 1–2 (research i koncepcja) są zakończone. Zacznij od etapu E4: utwórz docs/PROJECT_MASTER_PLAN.md i docs/INTEGRATION_LOG.md, sprawdź `node -v` i aktualne wersje pakietów przez `npm view`, a potem uruchom subagenta frontend-motion na E4.1–E4.3 (repo Next.js static export + syntetyczna sekwencja testowa + silnik sekwencji na stronie /lab). Pracuj autonomicznie, aktualizuj PROJECT_STATUS.md, a na końcu podaj, jak uruchomić /lab i co przeszło z bramki prototypu (§5).
---

Wymagania na komputerze: Node.js 20+ (sprawdź `node -v`), git, opcjonalnie ffmpeg (do klatek testowych).
