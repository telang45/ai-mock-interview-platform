import re

def detect_consecutive_repeated_words(transcript: str) -> dict[str, int]:
    """
    Detect immediate multi-word stuttering / consecutive repetitions in a transcript.
    Flags words ONLY if they are repeated consecutively back-to-back in immediate succession
    (e.g., 'technical technical technical' or 'I I I').
    Does not flag words repeated naturally across separate sentences.
    Returns a dict mapping the word to its maximum consecutive repetition count.
    """
    if not transcript or not isinstance(transcript, str):
        return {}

    tokens = []
    for raw in transcript.split():
        cleaned = re.sub(r"^[^\w']+|[^\w']+$", "", raw)
        if cleaned:
            tokens.append(cleaned)

    if not tokens:
        return {}

    max_repeats: dict[str, int] = {}
    current_word = tokens[0]
    current_count = 1

    for w in tokens[1:]:
        if w.lower() == current_word.lower():
            current_count += 1
            if current_count > 2:
                display_word = current_word if current_word.isupper() else current_word.lower()
                existing_max = max_repeats.get(display_word, 0)
                if current_count > existing_max:
                    max_repeats[display_word] = current_count
        else:
            current_word = w
            current_count = 1

    return max_repeats

def generate_delivery_feedback(analysis: dict) -> list[str]:
    tips = []

    # 1. Fillers
    filler_words = analysis.get("filler_words") or {}
    filler_count = sum(filler_words.values())
    if filler_count > 3:
        tips.append(f"You used {filler_count} filler words (e.g., 'um', 'like'). Try pausing instead.")

    # 2. Pace
    pace = analysis.get("pace_wpm")
    if pace is not None:
        # Format pace nicely: convert float to int if it has no fractional part
        pace_str = int(pace) if isinstance(pace, (int, float)) and pace == int(pace) else pace
        if pace > 160:
            tips.append(f"Your pace was {pace_str} WPM – a bit fast. Aim for 130‑150 WPM.")
        elif pace < 100:
            tips.append(f"Your pace was {pace_str} WPM – slightly slow. Speed up a little.")

    # 3. Pauses
    pause_count = analysis.get("pause_count")
    if pause_count is not None and pause_count > 2:
        tips.append(f"You had {pause_count} long pauses. Structure your answer with STAR to keep flow.")

    # 4. Repeats (Consecutive Multi-Word Stuttering / Burst Detection)
    transcript = analysis.get("answer_transcript") or analysis.get("transcript")
    if transcript and isinstance(transcript, str) and transcript.strip():
        repeated_words = detect_consecutive_repeated_words(transcript)
    else:
        repeated_words = analysis.get("repeated_words") or {}

    max_repeat_word = None
    max_repeat_count = 0
    for word, count in repeated_words.items():
        if count > 2 and count > max_repeat_count:
            max_repeat_word = word
            max_repeat_count = count

    if max_repeat_word is not None:
        example_phrase = " ".join([max_repeat_word] * max_repeat_count)
        tips.append(
            f"You repeated '{max_repeat_word}' {max_repeat_count} times consecutively "
            f"(e.g., '{example_phrase}'). Take a breath to collect your thoughts before speaking."
        )

    # 5. Inappropriate
    inappropriate_words = analysis.get("inappropriate_words") or []
    if inappropriate_words:
        words_str = ", ".join(inappropriate_words)
        tips.append(f"Avoid these words: {words_str}. Keep it professional.")

    # 6. Expression
    facial_expression = analysis.get("facial_expression") or {}
    confidence_score = facial_expression.get("confidence_score")
    if confidence_score is not None and confidence_score < 0.5:
        tips.append("You appeared nervous. Take a deep breath and smile.")

    return tips[:3]
