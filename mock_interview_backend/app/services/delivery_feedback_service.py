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
            tips.append(f"Your pace was {pace_str} WPM \u2013 a bit fast. Aim for 130\u2011150 WPM.")
        elif pace < 100:
            tips.append(f"Your pace was {pace_str} WPM \u2013 slightly slow. Speed up a little.")

    # 3. Pauses
    pause_count = analysis.get("pause_count")
    if pause_count is not None and pause_count > 2:
        tips.append(f"You had {pause_count} long pauses. Structure your answer with STAR to keep flow.")

    # 4. Repeats
    repeated_words = analysis.get("repeated_words") or {}
    max_repeat_word = None
    max_repeat_count = 0
    for word, count in repeated_words.items():
        if count > 2 and count > max_repeat_count:
            max_repeat_word = word
            max_repeat_count = count
    if max_repeat_word is not None:
        tips.append(f"You repeated '{max_repeat_word}' {max_repeat_count} times. Vary your vocabulary.")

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
