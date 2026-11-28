
from math import radians, sin, cos, sqrt, atan2
from datetime import datetime


def calculate_category_similarity(category1, category2):

    if not category1 or not category2:
        return None

    return 1.0 if category1.strip().lower() == category2.strip().lower() else 0.0


def calculate_location_similarity(
    lat1, lon1, lat2, lon2,
    max_distance_km=50
):

    if None in (lat1, lon1, lat2, lon2):
        return None

    earth_radius = 6371

    lat1 = radians(lat1)
    lon1 = radians(lon1)
    lat2 = radians(lat2)
    lon2 = radians(lon2)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        sin(dlat / 2) ** 2
        + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    )

    distance = 2 * earth_radius * atan2(
        sqrt(a), sqrt(1 - a)
    )

    score = max(0, 1 - distance / max_distance_km)

    return round(score, 4)


def calculate_date_similarity(
    date1, date2,
    max_days=30
):

    if not date1 or not date2:
        return None

    try:
        date1 = datetime.fromisoformat(
            date1.replace("Z", "+00:00")
        ).date()

        date2 = datetime.fromisoformat(
            date2.replace("Z", "+00:00")
        ).date()

    except ValueError:
        return None

    difference = abs((date1 - date2).days)

    score = max(0, 1 - difference / max_days)

    return round(score, 4)
