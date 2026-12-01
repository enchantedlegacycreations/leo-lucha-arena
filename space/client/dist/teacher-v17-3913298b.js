/* Arena v17 privacy fix (2026-11-30).
   v16 and earlier stored the class code in localStorage after a single
   entry, and cached the whole class roster next to it as an offline
   snapshot — so the start screen reopened the full roster (names, teams,
   points) on every later visit to the same browser, with no code entered.
   The v17 app bundle keeps the class code and the snapshot in
   sessionStorage instead: they live only for the visit in which the code
   is entered. This script removes the permanent copies older versions
   left on this device, so no roster data stays behind at rest. */
try { window.localStorage.removeItem("arena.classCode"); } catch (e) {}
try { window.localStorage.removeItem("arena.snapshot.v1"); } catch (e) {}
