# LifeLens PWA Testing Checklist — iPhone

Use this checklist every time you test LifeLens as an installed PWA on iPhone.
Both devices must be on the **same Wi-Fi network**.

---

## 1. Find Your Mac IP Address

Open Terminal and run:

```bash
ipconfig getifaddr en0
```

Example output: `192.168.68.134`

> If `en0` returns nothing, try `en1` (some Macs use en1 for Wi-Fi).

---

## 2. Set NEXT_PUBLIC_API_BASE_URL

In the frontend directory, create or update `.env.local`:

```bash
cd ~/LifeLens/frontend/lifelens
```

```
# .env.local
NEXT_PUBLIC_API_BASE_URL=http://192.168.68.134:8080/api
BACKEND_URL=http://192.168.68.134:8080
```

Replace `192.168.68.134` with the IP from Step 1.

---

## 3. Start the Spring Boot Backend

```bash
cd ~/LifeLens/backend/lifelens-api
mvn spring-boot:run
```

Confirm it started:

```
Started LifeLensApplication in X seconds
```

Spring Boot binds to `0.0.0.0` by default — no extra config needed.

Verify it's reachable from the Mac:

```bash
curl http://192.168.68.134:8080/api/oura/status
```

Expected: `{"success":true,...}`

---

## 4. Start the Next.js Frontend on All Interfaces

```bash
cd ~/LifeLens/frontend/lifelens
npm run dev -- --hostname 0.0.0.0
```

Confirm it started:

```
- Local:    http://localhost:3000
- Network:  http://192.168.68.134:3000   ← iPhone will use this
```

> The `--hostname 0.0.0.0` flag makes Next.js listen on your LAN IP,
> not just localhost. Without it, iPhones cannot reach the frontend.

---

## 5. Open in iPhone Safari

1. On iPhone, open **Safari**
2. Navigate to: `http://192.168.68.134:3000`
3. The LifeLens dashboard should load
4. Check that the page is not broken — no blank screen, no API errors

---

## 6. Add to Home Screen

1. In Safari, tap the **Share** button (box with arrow pointing up)
2. Scroll down and tap **Add to Home Screen**
3. Name: `LifeLens` (should be pre-filled)
4. Tap **Add**
5. Return to the iPhone Home Screen — the LifeLens icon should appear

**Verify standalone mode:**
- Open from the Home Screen icon
- The Safari address bar should be **gone**
- Status bar (time/battery) shows at the top
- LifeLens TopBar appears directly below the status bar — no overlap

---

## 7. Test Start Pulse (Voice Recording)

- [ ] Open LifeLens from the Home Screen icon
- [ ] Tap **Start Pulse** (large green circle)
- [ ] iPhone prompts for **microphone permission** — tap Allow
- [ ] Speak a short reflection: *"Feeling good today, had a productive morning"*
- [ ] Tap the red stop button
- [ ] Loading spinner appears: *"Saving your reflection…"*
- [ ] Loading spinner appears: *"Generating your intelligence…"*
- [ ] **Today's Intelligence card** updates with mood/energy/stress bars
- [ ] Reflection appears in the **Today's Reflection** card

**Pass criteria:** Voice captured → saved → intelligence generated without errors.

---

## 8. Test Oura Metrics

- [ ] Scroll to the **Health Metrics** card on the dashboard
- [ ] If Oura is connected: scores for Sleep, Readiness, Activity should appear
- [ ] Tap **Sync Now** — spinner appears, then data refreshes
- [ ] Metric tiles (HRV, Steps, Active Cal, etc.) update with today's values

**If not connected:**
- [ ] Tap **Connect Oura Ring**
- [ ] Safari opens the Oura OAuth page
- [ ] Authorise → redirected back to LifeLens dashboard
- [ ] `?oura=connected` removed from URL, status shows Connected

**Pass criteria:** Oura data visible on iPhone with no CORS errors in Safari console.

---

## 9. Test Ask LifeLens

- [ ] Tap **Insights** in the bottom nav
- [ ] **30-Day Metrics** section shows Oura averages (Sleep, Readiness, Activity)
- [ ] Tap **Sync 30 Days** — wait for sync to complete, counts update
- [ ] Tap **Generate** in the *Generate Summary* section
  - Spinner: *"Analysing your last 30 days…"*
  - Summary paragraph appears with patterns and focus areas
- [ ] Tap a **suggested question** chip (e.g. *"Why was my energy low?"*)
  - User bubble appears on the right
  - Thinking spinner bubble appears
  - Answer bubble appears with patterns and recommendations
- [ ] Type a custom question in the input field, tap the send button
- [ ] Answer renders correctly

**Pass criteria:** All three sections work; chat history builds up correctly on iPhone screen size.

---

## 10. Test Food Log

- [ ] Tap **Food** in the bottom nav
- [ ] Summary bar (Calories, Protein, Carbs, Sugar) shows at the top
- [ ] Tap **Add** (top right of Today's Meals section)
- [ ] Edit form opens below the header
  - Fill in: Time = `08:00`, Meal Type = `Breakfast`
  - Add food item: `Oats` · Qty: `1 bowl`
  - Tap **Save**
- [ ] New meal card appears in the mobile card list
- [ ] Tap **Analyse AI** on the card
  - Spinner: *"Analysing…"*
  - Macro badges (Protein/Carbs/Sugar) update on the card

**Pass criteria:** Mobile card layout visible (not table), form usable on iPhone keyboard, AI analysis completes.

---

## 11. Test Morning Coach Page

- [ ] Tap **Coach** in the sidebar (desktop) or navigate to `/settings/morning-coach`
- [ ] **Preferences card** shows:
  - Enable toggle (ON)
  - Reminder Time set
  - Preferred Wake Time
  - Notification Channel: In-App
- [ ] Tap **Save Settings** — button shows *"✓ Saved"*
- [ ] Tap **Generate Morning Coach** in the *Generate Now* section
  - Spinner: *"Generating…"*
  - Button changes to *"✓ Generated"*
  - *"View on Dashboard →"* link appears
- [ ] Tap *View on Dashboard* → navigate to dashboard
- [ ] **Morning Coach card** at top of dashboard shows:
  - Energy forecast badge (High / Medium / Low)
  - Sleep and Readiness score chips
  - Coach message
  - Recommended Focus section
  - Suggested Actions checklist
  - Smart Wake · Coming Soon placeholder

**Pass criteria:** Settings save, manual generation works, card displays correctly on iPhone.

---

## 12. Test Offline Page

- [ ] With the app open, switch iPhone to **Airplane Mode**
- [ ] Navigate to any page (e.g. tap Insights)
- [ ] The offline page appears:
  - *"LifeLens is offline. Please reconnect."*
  - *"Your reflections and health data are not stored offline."*
  - **Try again** button visible
- [ ] Turn Airplane Mode off
- [ ] Tap **Try again** → dashboard loads

**Pass criteria:** Offline page shows gracefully; data not leaked from cache.

---

## Common Issues

| Symptom | Fix |
|---|---|
| iPhone shows blank page | Check `NEXT_PUBLIC_API_BASE_URL` is set in `.env.local` and frontend restarted |
| API calls fail (network error) | Confirm Spring Boot is running; test `curl http://MAC_IP:8080/api/oura/status` from Mac |
| CORS error in Safari console | Confirm `CorsConfig.java` is deployed (allows all origins on `/api/**`) |
| "Add to Home Screen" missing | Must use Safari — Chrome on iOS does not support PWA install |
| Status bar overlaps TopBar in standalone | `ll-topbar` class must be on the `<header>` — check `TopBar.tsx` |
| Voice recording fails | Grant microphone permission in iPhone Settings → Safari → Microphone |
| Input zooms in on focus | Font size on inputs must be ≥ 16px — handled by `@media (pointer: coarse)` in `globals.css` |
