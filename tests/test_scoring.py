"""Offline tests for the benchmark's grading rules."""
from datetime import date, datetime
from decimal import Decimal

import pytest

from eval.scoring import is_id, same_info

GOLD = (["MemberID", "FirstName", "LastName"], [[3, "James", "Wilson"]])


@pytest.mark.parametrize("name,expected", [
    ("MemberID", True), ("member_id", True), ("id", True), ("PlanId", True),
    ("COUNT(DISTINCT MemberID)", False), ("TotalPaid", False), ("total_paid", False),
])
def test_is_id(name, expected):
    assert is_id(name) is expected


@pytest.mark.parametrize("cols,row", [
    (["MemberID", "total"], [3, 549.99]),
    (["FirstName", "LastName"], ["James", "Wilson"]),
    (["MemberName", "total"], ["James Wilson", 549.99]),
])
def test_a_member_can_be_identified_by_id_or_name(cols, row):
    assert same_info(*GOLD, cols, [row])


def test_a_count_that_equals_the_id_is_not_a_match():
    assert not same_info(*GOLD, ["MemberID", "FirstName", "LastName", "n"], [[1, "Ahmed", "Al-Rashid", 3]])
    assert not same_info(*GOLD, ["n"], [[3]])


def test_an_id_that_equals_the_value_is_not_a_match():
    assert not same_info(["COUNT(*)"], [[8]], ["MemberID"], [[8]])


def test_values_must_belong_to_the_right_row():
    gold = (["TrainerID", "n"], [[1, 5], [2, 7]])
    assert same_info(*gold, ["TrainerID", "classes"], [[2, 7], [1, 5]])
    assert not same_info(*gold, ["TrainerID", "classes"], [[1, 7], [2, 5]])


def test_row_count_must_match():
    assert not same_info(*GOLD, GOLD[0], GOLD[1] * 2)
    assert not same_info(*GOLD, GOLD[0], [])


def test_number_and_date_types_are_compared_by_value():
    assert same_info(["v"], [[Decimal("45.666667")]], ["avg_rate"], [[45.67]])
    assert same_info(["d"], [[date(2024, 5, 6)]], ["d"], [[datetime(2024, 5, 6)]])
