from datetime import date, timedelta
from typing import List, Optional, Sequence, Tuple


def compute_bmi(weight_kg: Optional[float], height_cm: Optional[float]) -> Optional[float]:
    if not weight_kg or not height_cm or height_cm <= 0 or weight_kg <= 0:
        return None
    height_m = height_cm / 100.0
    return round(weight_kg / (height_m * height_m), 1)


def compute_rolling_averages(entries: Sequence[Tuple[date, float]]) -> dict:
    """
    Compute 7-day and 30-day rolling averages and weekly trend from sorted (date, weight_kg) entries.
    Never interprets a single daily reading as actual tissue gain.
    """
    if not entries:
        return {
            "latest_weight_kg": None,
            "weekly_average_kg": None,
            "previous_weekly_average_kg": None,
            "monthly_average_kg": None,
            "weekly_trend_kg": None,
            "trend_note": "Log at least 2 weeks of weigh-ins to establish a reliable rolling weight trend.",
        }

    sorted_entries = sorted(entries, key=lambda x: x[0])
    latest_date, latest_weight = sorted_entries[-1]

    last_7 = [w for d, w in sorted_entries if d >= latest_date - timedelta(days=6)]
    prev_7 = [
        w
        for d, w in sorted_entries
        if (latest_date - timedelta(days=13)) <= d <= (latest_date - timedelta(days=7))
    ]
    last_30 = [w for d, w in sorted_entries if d >= latest_date - timedelta(days=29)]

    weekly_avg = round(sum(last_7) / len(last_7), 2) if last_7 else None
    prev_weekly_avg = round(sum(prev_7) / len(prev_7), 2) if prev_7 else None
    monthly_avg = round(sum(last_30) / len(last_30), 2) if last_30 else None

    weekly_trend = None
    if weekly_avg is not None and prev_weekly_avg is not None:
        weekly_trend = round(weekly_avg - prev_weekly_avg, 2)
        note = (
            f"7-day rolling average changed by {weekly_trend:+.2f} kg compared to the prior 7-day window. "
            "Daily fluctuations from hydration and meals are smoothed out."
        )
    else:
        note = "Single-day weigh-ins fluctuate with hydration and food volume. Keep logging to build a 14-day rolling trend."

    return {
        "latest_weight_kg": round(latest_weight, 2),
        "weekly_average_kg": weekly_avg,
        "previous_weekly_average_kg": prev_weekly_avg,
        "monthly_average_kg": monthly_avg,
        "weekly_trend_kg": weekly_trend,
        "trend_note": note,
    }
