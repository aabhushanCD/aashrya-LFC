from datetime import timedelta

# How long users have to submit a review after job completion
REVIEW_WINDOW = timedelta(days=2)

# How long a review can be edited after creation
UPDATE_WINDOW = timedelta(hours=24)

# Delay before a single-sided review becomes visible
REVIEW_VISIBILITY_DELAY = timedelta(days=2)