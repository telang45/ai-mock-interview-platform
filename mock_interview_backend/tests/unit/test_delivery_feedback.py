import pytest
from app.services.delivery_feedback_service import generate_delivery_feedback

def test_delivery_feedback_rule_priority_and_caps():
    # 1. Test high fillers (>3)
    analysis = {"filler_words": {"um": 3, "like": 2}}
    tips = generate_delivery_feedback(analysis)
    assert len(tips) == 1
    assert "used 5 filler words" in tips[0]

    # 2. Test pace (too fast >160, too slow <100, normal)
    analysis_fast = {"pace_wpm": 170}
    tips_fast = generate_delivery_feedback(analysis_fast)
    assert len(tips_fast) == 1
    assert "pace was 170 WPM – a bit fast" in tips_fast[0]

    analysis_slow = {"pace_wpm": 90}
    tips_slow = generate_delivery_feedback(analysis_slow)
    assert len(tips_slow) == 1
    assert "pace was 90 WPM – slightly slow" in tips_slow[0]

    analysis_normal = {"pace_wpm": 130}
    tips_normal = generate_delivery_feedback(analysis_normal)
    assert len(tips_normal) == 0

    # 3. Test pauses (>2)
    analysis_pauses = {"pause_count": 4}
    tips_pauses = generate_delivery_feedback(analysis_pauses)
    assert len(tips_pauses) == 1
    assert "had 4 long pauses" in tips_pauses[0]

    # 4. Test repeated words (>2)
    analysis_repeats = {"repeated_words": {"basically": 4}}
    tips_repeats = generate_delivery_feedback(analysis_repeats)
    assert len(tips_repeats) == 1
    assert "repeated 'basically' 4 times" in tips_repeats[0]

    # 5. Test inappropriate words
    analysis_inappropriate = {"inappropriate_words": ["swear", "curse"]}
    tips_inappropriate = generate_delivery_feedback(analysis_inappropriate)
    assert len(tips_inappropriate) == 1
    assert "Avoid these words: swear, curse" in tips_inappropriate[0]

    # 6. Test low confidence (<0.5)
    analysis_confidence = {"facial_expression": {"confidence_score": 0.3}}
    tips_confidence = generate_delivery_feedback(analysis_confidence)
    assert len(tips_confidence) == 1
    assert "appeared nervous" in tips_confidence[0]

    # 7. Test length cap (must never exceed 3 tips)
    analysis_all = {
        "filler_words": {"um": 5},
        "pace_wpm": 180,
        "pause_count": 5,
        "repeated_words": {"actually": 4},
        "inappropriate_words": ["bad"],
        "facial_expression": {"confidence_score": 0.2}
    }
    tips_all = generate_delivery_feedback(analysis_all)
    assert len(tips_all) == 3
    # Check that it returns the first three rules by priority:
    # 1. Fillers, 2. Pace, 3. Pauses
    assert "filler words" in tips_all[0]
    assert "pace was 180 WPM" in tips_all[1]
    assert "long pauses" in tips_all[2]
