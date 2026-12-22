"""Build a second, larger gym database with the same schema.

The sample data is tiny, so a wrong query can return the right number by luck. A query only counts
as correct if it matches the gold query on the sample data and on this database too.
The data is generated from a fixed seed, so every run scores against the same rows.
"""
import random
from datetime import date, datetime, timedelta

from sqlalchemy import create_engine, inspect
from sqlalchemy.engine import make_url

SUFFIX = "_eval"
SEED = 10
FIRST = ["Nora", "Paul", "Ines", "Tariq", "Greta", "Hugo", "Mila", "Jonas", "Aisha", "Felix"]
LAST = ["Vogel", "Costa", "Brandt", "Novak", "Osei"]


def _days(rnd, start: date, end: date) -> date:
    return start + timedelta(days=rnd.randint(0, (end - start).days))


def _rows(rnd):
    """Rows added on top of the sample data, per table."""
    members = [(f, l, f"{f}.{l}@mail.test".lower(), f"+49-30-{i:07d}",
                _days(rnd, date(1960, 1, 1), date(2006, 1, 1)),
                rnd.choice(["Male", "Female", "Other"]),
                f"Teststr. {i}, {rnd.choice(['Berlin', 'Hamburg', 'Munich'])}",
                _days(rnd, date(2022, 6, 1), date(2024, 5, 14)),
                rnd.choices(["Active", "Inactive", "Suspended"], [6, 3, 1])[0])
               for i, (f, l) in enumerate((f, l) for f in FIRST for l in LAST)]
    member_ids = range(1, 10 + len(members) + 1)

    trainers = [(f, l, f"{f}.{l}@gym.test".lower(), f"+49-40-{i:07d}", spec,
                 _days(rnd, date(2019, 1, 1), date(2024, 4, 1)), rate, f"Level {rnd.randint(1, 3)}")
                for i, (f, l, spec, rate) in enumerate([
                    ("Tom", "Adler", "Yoga & Pilates", 36.5), ("Lia", "Moreau", "HIIT & Cardio", 47.5),
                    ("Ben", "Schulz", "Cycling & Endurance", 41.0), ("Eva", "Lindt", "Strength", 55.5),
                    ("Ali", "Demir", "Zumba & Dance Fitness", 33.0)])]
    trainer_ids = range(1, 6 + len(trainers) + 1)

    types = ["Yoga", "HIIT", "Cycling", "Pilates", "Zumba", "Strength", "Cardio"]
    rooms = ["Studio A", "Studio B", "Main Hall", "Cycle Room"]
    classes = [(f"{rnd.choice(types)} Session {i}", rnd.choice(trainer_ids[:-1]),  # the last teaches none
                datetime.combine(_days(rnd, date(2024, 3, 1), date(2024, 6, 30)), datetime.min.time())
                + timedelta(hours=rnd.randint(7, 20)),
                rnd.choice([30, 45, 60, 75, 90]), rnd.randint(8, 30), rnd.choice(rooms),
                rnd.choice(types)) for i in range(1, 25)]
    class_ids = range(1, 8 + len(classes) + 1)
    class_weight = [rnd.random() ** 2 + 0.05 for _ in class_ids]
    member_weight = [rnd.random() ** 2 + 0.02 for _ in member_ids]

    prices = {1: (1, 29.99), 2: (1, 49.99), 3: (1, 79.99), 4: (12, 499.99), 5: (1, 19.99)}
    subscriptions, payments = [], []
    for _ in range(130):
        member = rnd.choices(member_ids, member_weight)[0]
        plan = rnd.choice(list(prices))
        months, price = prices[plan]
        start = _days(rnd, date(2023, 6, 1), date(2024, 5, 14))
        status = rnd.choices(["Paid", "Pending", "Overdue"], [7, 2, 2])[0]
        paid = price if status == "Paid" else rnd.choice([0, 10, 15.5])
        subscriptions.append((member, plan, start, start + timedelta(days=30 * months), status, paid))
        if paid:
            payments.append((member, paid, start, rnd.choice(
                ["Cash", "Credit Card", "Debit Card", "Bank Transfer", "Online"]), "Subscription"))

    sessions = []
    for _ in range(70):
        member, trainer = rnd.choices(member_ids, member_weight)[0], rnd.choice(trainer_ids)
        day = _days(rnd, date(2024, 2, 1), date(2024, 6, 15))
        status = ("Scheduled" if day > date(2024, 5, 15)
                  else rnd.choices(["Completed", "Cancelled"], [4, 1])[0])
        sessions.append((member, trainer, datetime.combine(day, datetime.min.time())
                         + timedelta(hours=rnd.randint(8, 19)), rnd.choice([30, 45, 60, 90]), None, status))
        if status == "Completed" and rnd.random() < 0.8:
            payments.append((member, rnd.choice([35, 45, 52.5, 60]), day,
                             rnd.choice(["Cash", "Credit Card", "Online"]), "Personal Training Session"))

    return {
        "Members": members,
        "Trainers": trainers,
        "FitnessClasses": classes,
        "Subscriptions": subscriptions,
        "Payments": payments,
        "PersonalTrainingSessions": sessions,
        "ClassBookings": [
            (rnd.choices(member_ids, member_weight)[0], rnd.choices(class_ids, class_weight)[0],
             _days(rnd, date(2024, 3, 1), date(2024, 5, 14)),
             rnd.choices(["Attended", "Booked", "Cancelled", "No-Show"], [6, 2, 1, 1])[0])
            for _ in range(260)],
        "Equipment": [
            (f"Machine {i}", rnd.choice(["Cardio", "Weights", "Strength", "Cycling", "Flexibility"]),
             _days(rnd, date(2018, 1, 1), date(2024, 3, 1)),
             rnd.choice(["Excellent", "Good", "Fair", "Under Maintenance"]),
             _days(rnd, date(2023, 6, 1), date(2024, 5, 10)),
             rnd.choice(["Cardio Zone", "Free Weights", "Strength Zone", "Cycle Room", "Studio A"]))
            for i in range(1, 26)],
        "MemberFitnessGoals": [
            (rnd.choice(member_ids),
             rnd.choice(["Weight Loss", "Muscle Gain", "Endurance", "Flexibility", "General Fitness"]),
             _days(rnd, date(2024, 3, 1), date(2025, 3, 1)), round(rnd.uniform(55, 110), 1),
             round(rnd.uniform(50, 95), 1), None, rnd.random() < 0.35) for _ in range(45)],
    }


def build(source_url: str) -> str:
    """(Re)create <database>_eval next to the source database and return its URL."""
    url = make_url(source_url)
    source, target = url.database, url.database + SUFFIX
    added = _rows(random.Random(SEED))
    engine = create_engine(url)
    tables = [t for t in inspect(engine).get_table_names() if t != "PaymentAuditLog"]
    columns = {t: [c["name"] for c in inspect(engine).get_columns(t)][1:] for t in tables}  # no auto ID
    with engine.begin() as conn:
        conn.exec_driver_sql(f"DROP DATABASE IF EXISTS `{target}`")
        conn.exec_driver_sql(f"CREATE DATABASE `{target}`")
        for table in tables:
            conn.exec_driver_sql(f"CREATE TABLE `{target}`.`{table}` LIKE `{source}`.`{table}`")
            conn.exec_driver_sql(f"INSERT INTO `{target}`.`{table}` SELECT * FROM `{source}`.`{table}`")
            if added.get(table):
                cols = columns[table]
                conn.exec_driver_sql(
                    f"INSERT INTO `{target}`.`{table}` ({', '.join(cols)}) "
                    f"VALUES ({', '.join(['%s'] * len(cols))})", added[table])
    engine.dispose()
    return url.set(database=target).render_as_string(hide_password=False)
