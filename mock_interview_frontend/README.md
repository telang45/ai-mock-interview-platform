# Speak Smart

Create a complete React app with TypeScript, Tailwind CSS. No real backend; use mock functions that return data instantly. Real browser APIs: getUserMedia (camera + mic), Web Speech API (real-time transcription). Light theme (white/light gray/soft blue), smooth scrolling, professional look.

**Mock Service Layer** – synchronous functions, storing user_id in localStorage. Return data exactly as:

- register(email,password,name) → { user_id, email, name }

- login(email,password) → { user_id }

- createSession({mode, domain, questions?, question_count?}) → { session_id, mode, domain, status, first_question:{question_id, text}, question_bank? (for scripted_bank: [{question_id,text,order}]) }

- getNextQuestion(sessionId) → { question_id, text, question_order, message } or { question_id:null, message:"No more questions." }

- submitAnswer(sessionId,payload) → { analysis_id, delivery_feedback:[string], content_feedback:{what_to_say_more, what_to_avoid, structural_tip}, next_question:{question_id,text,question_order}|null } (content_feedback for ALL modes)

- endSession(sessionId) → { session_id, status:"completed", report:{ avg_pace_wpm, total_filler_count, avg_confidence_score, total_pause_count, metrics_breakdown, summary_text, generated_at } }

- getDashboard(filters?) → { confidence_trend:[{session_id,date,avg_confidence}], filler_trend:[{session_id,date,total_fillers}], pace_trend:[{session_id,date,avg_pace}] }

- getHistory(filters?) → { sessions:[{session_id,mode,domain,started_at,ended_at,status}] }

- getSessionDetail(id) → { session_id, mode, domain, questions:[{question_text, analysis:{filler_words,pace_wpm,pause_count,delivery_feedback,content_feedback,...}}], report? } (no transcript)

- checkComparisonEligibility() → { eligible:true, completed_session_count:3 }

- compareSessions(idA,idB) → { comparison_id, session_a_metrics, session_b_metrics, llm_insight }

**App Pages & UI**

1. Login/Register – forms. Store user_id, redirect to Dashboard.

2. Dashboard – charts (confidence, fillers, pace). Buttons: "Start New Interview"→/setup, "Interview History"→/history, "Compare Sessions"→/compare (always visible), "Unlock Pro Model – Coming Soon" (static badge).

3. Interview Setup – domain dropdown, mode cards (My Own Questions: textarea; System Bank: number input; Live Adaptive: no extra). "Begin Interview" button calls createSession, navigates to /interview/{sessionId}.

4. Interview Screen (core) – split layout: left sidebar (30%) with session history list & current Q&A log; right main (70%) contains:

   - Camera feed (real video from getUserMedia, mirror view).

   - Current question.

   - Live transcription (Web Speech API).

   - "Finish Answer" button → stop camera/mic, compute analysis locally (fillers, pace, pauses, repeated words, inappropriate words, random confidence score). For live_adaptive mode, include answer_transcript (the full text; never stored). Call submitAnswer. Show coaching card (delivery_feedback + content_feedback). If next_question exists, show "Start Answering Next Question" button (restarts camera/mic, clears transcript, shows next question). Else "End Interview"→endSession, display report.

   - Camera/mic must start on answering, stop on finish, restart for next.

5. History Page – list sessions from getHistory. Click opens detail (questions + analysis, no transcript).

6. Comparison Page – two session dropdowns, "Compare" button shows side-by-side metrics and LLM insight.

**Real-time Processing**: Speech API transcribes. Count fillers (um,uh,like,basically,you know). Pace=wordCount/elapsedMinutes. Simulate pauses (random ≤2). Find repeated words >2 times. Inappropriate words list check. Confidence score random (0.4-0.9).

**Constraints**: No HTTP, all mock. Clean code, functional components, hooks. React Router. Chart.js for charts. Tailwind CSS. Works in Lovable preview. Camera/transcription must work live.

Now generate the complete project.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7df1f761-b1db-4d5b-af8d-e734d7e643b4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
