# # search/filters.py
# from datetime import datetime
# from accounts.models import  Availability
# from caretakers.models import CaretakerProfile 


# def filter_by_availability(qs, day, time):
#     qs = qs.filter(
#         availabilities__day_of_week=day
#     )

#     if time:
#         qs = qs.filter(
#             availabilities__start_time__lte=time,
#             availabilities__end_time__gte=time
#         )

#     return qs.distinct()


# def filter_by_salary(qs, min_rate, max_rate):
#     if min_rate is not None:
#         qs = qs.filter(hourly_rate__gte=min_rate)

#     if max_rate is not None:
#         qs = qs.filter(hourly_rate__lte=max_rate)

#     return qs


# def filter_by_rating(qs, min_rating):
#     if min_rating is not None:
#         qs = qs.filter(rating__gte=min_rating)

#     return qs


from accounts.models import Availability
from caretakers.models import CaretakerProfile


def filter_by_availability(qs, day=None, time=None):
    """
    Filters caretakers based on availability day & time
    """
    if day:
        qs = qs.filter(availabilities__day_of_week=day)

    if time:
        qs = qs.filter(
            availabilities__start_time__lte=time,
            availabilities__end_time__gte=time
        )

    return qs.distinct()


def filter_by_salary(qs, min_rate=None, max_rate=None):
    if min_rate is not None:
        qs = qs.filter(hourly_rate__gte=min_rate)

    if max_rate is not None:
        qs = qs.filter(hourly_rate__lte=max_rate)

    return qs


def filter_by_rating(qs, min_rating=None):
    if min_rating is not None:
        qs = qs.filter(rating__gte=min_rating)

    return qs


def apply_caretaker_filters(qs, params):
    """
    Central filter orchestrator
    """

    qs = filter_by_salary(
        qs,
        params.get("min_salary"),
        params.get("max_salary")
    )

    qs = filter_by_rating(
        qs,
        params.get("min_rating")
    )

    qs = filter_by_availability(
        qs,
        params.get("day"),
        params.get("time")
    )

    return qs
