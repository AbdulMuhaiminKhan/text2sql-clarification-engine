import pytest

from text2sql.cutoffs import invented_cutoffs


@pytest.mark.parametrize("question,sql,expected", [
    ("How many big payments?", "SELECT COUNT(*) FROM Payments WHERE Amount >= 1000", [">= 1000"]),
    ("Who joined lately?", "SELECT * FROM Members ORDER BY JoinDate DESC LIMIT 10", ["LIMIT 10"]),
    ("Which machines are old?", "... WHERE d < DATE_SUB('2024-05-15', INTERVAL 5 YEAR)", ["INTERVAL 5"]),
    # The user gave the number, in digits or in words
    ("Trainers above 40 an hour", "... WHERE HourlyRate > 40", []),
    ("Payments over 1,000 euros", "... WHERE Amount > 1000", []),
    ("Members with more than one payment", "... HAVING COUNT(*) >= 2", []),
    ("Top three plans", "... ORDER BY n DESC LIMIT 3", []),
    # The same length in another unit
    ("Classes in the last two weeks", "... INTERVAL 14 DAY", []),
    ("Classes longer than an hour", "... WHERE DurationMinutes > 60", []),
    ("Payments in the past 3 weeks", "... INTERVAL 30 DAY", ["INTERVAL 30"]),
    # No choice was made
    ("Most expensive plan", "... ORDER BY Price DESC LIMIT 1", []),
    ("Payments last month", "... >= DATE_SUB('2024-05-01', INTERVAL 1 MONTH)", []),
    ("Who joined this year?", "... WHERE YEAR(JoinDate) >= 2024", []),
    ("Bookings per class", "... WHERE Room = 'Hall > 50' AND ClassID = 7", []),
])
def test_invented_cutoffs(question, sql, expected):
    assert invented_cutoffs(sql, question, "2024-05-15") == expected
