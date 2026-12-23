const GYM_SQL = "CREATE TABLE Members (\n    MemberID      INTEGER PRIMARY KEY,\n    FirstName     VARCHAR(50)   NOT NULL,\n    LastName      VARCHAR(50)   NOT NULL,\n    Email         VARCHAR(100)  NOT NULL UNIQUE,\n    Phone         VARCHAR(20)   NOT NULL,\n    DateOfBirth   DATE          NOT NULL,\n    Gender        TEXT NOT NULL,\n    Address       VARCHAR(200),\n    JoinDate      DATE          NOT NULL DEFAULT (CURRENT_DATE),\n    Status        TEXT NOT NULL DEFAULT 'Active'\n);\nCREATE TABLE MembershipPlans (\n    PlanID        INTEGER PRIMARY KEY,\n    PlanName      VARCHAR(100)  NOT NULL UNIQUE,\n    DurationMonths INT          NOT NULL,\n    Price         REAL NOT NULL,\n    Description   VARCHAR(255),\n    MaxClassBookings INT        DEFAULT 10\n);\nCREATE TABLE Subscriptions (\n    SubscriptionID INTEGER PRIMARY KEY,\n    MemberID       INT          NOT NULL,\n    PlanID         INT          NOT NULL,\n    StartDate      DATE         NOT NULL,\n    EndDate        DATE         NOT NULL,\n    PaymentStatus  TEXT NOT NULL DEFAULT 'Pending',\n    AmountPaid     REAL,\n    FOREIGN KEY (MemberID) REFERENCES Members(MemberID),\n    FOREIGN KEY (PlanID)   REFERENCES MembershipPlans(PlanID)\n);\nCREATE TABLE Trainers (\n    TrainerID     INTEGER PRIMARY KEY,\n    FirstName     VARCHAR(50)   NOT NULL,\n    LastName      VARCHAR(50)   NOT NULL,\n    Email         VARCHAR(100)  NOT NULL UNIQUE,\n    Phone         VARCHAR(20)   NOT NULL,\n    Specialization VARCHAR(100) NOT NULL,\n    HireDate      DATE          NOT NULL,\n    HourlyRate    REAL NOT NULL,\n    CertificationLevel VARCHAR(50) DEFAULT 'Level 1'\n);\nCREATE TABLE FitnessClasses (\n    ClassID       INTEGER PRIMARY KEY,\n    ClassName     VARCHAR(100)  NOT NULL,\n    TrainerID     INT           NOT NULL,\n    Schedule      DATETIME      NOT NULL,\n    DurationMinutes INT         NOT NULL DEFAULT 60,\n    MaxCapacity   INT           NOT NULL DEFAULT 20,\n    Room          VARCHAR(50),\n    ClassType     TEXT NOT NULL,\n    FOREIGN KEY (TrainerID) REFERENCES Trainers(TrainerID)\n);\nCREATE TABLE ClassBookings (\n    BookingID     INTEGER PRIMARY KEY,\n    MemberID      INT           NOT NULL,\n    ClassID       INT           NOT NULL,\n    BookingDate   DATE          NOT NULL DEFAULT (CURRENT_DATE),\n    AttendanceStatus TEXT NOT NULL DEFAULT 'Booked',\n    FOREIGN KEY (MemberID) REFERENCES Members(MemberID),\n    FOREIGN KEY (ClassID)  REFERENCES FitnessClasses(ClassID)\n);\nCREATE TABLE Equipment (\n    EquipmentID   INTEGER PRIMARY KEY,\n    EquipmentName VARCHAR(100)  NOT NULL,\n    Category      VARCHAR(50)   NOT NULL,\n    PurchaseDate  DATE,\n    Condition_    TEXT NOT NULL DEFAULT 'Good',\n    LastMaintained DATE,\n    Location      VARCHAR(50)\n);\nCREATE TABLE PersonalTrainingSessions (\n    SessionID     INTEGER PRIMARY KEY,\n    MemberID      INT           NOT NULL,\n    TrainerID     INT           NOT NULL,\n    SessionDate   DATETIME      NOT NULL,\n    DurationMinutes INT         NOT NULL DEFAULT 60,\n    Notes         TEXT,\n    Status        TEXT NOT NULL DEFAULT 'Scheduled',\n    FOREIGN KEY (MemberID)  REFERENCES Members(MemberID),\n    FOREIGN KEY (TrainerID) REFERENCES Trainers(TrainerID)\n);\nCREATE TABLE Payments (\n    PaymentID     INTEGER PRIMARY KEY,\n    MemberID      INT           NOT NULL,\n    Amount        REAL NOT NULL,\n    PaymentDate   DATE          NOT NULL DEFAULT (CURRENT_DATE),\n    PaymentMethod TEXT NOT NULL,\n    Description   VARCHAR(255),\n    FOREIGN KEY (MemberID) REFERENCES Members(MemberID)\n);\nCREATE TABLE MemberFitnessGoals (\n    GoalID        INTEGER PRIMARY KEY,\n    MemberID      INT           NOT NULL,\n    GoalType      TEXT NOT NULL,\n    TargetDate    DATE,\n    CurrentWeight REAL,\n    TargetWeight  REAL,\n    Notes         TEXT,\n    Achieved      BOOLEAN       DEFAULT FALSE,\n    FOREIGN KEY (MemberID) REFERENCES Members(MemberID)\n);\nINSERT INTO Members (FirstName, LastName, Email, Phone, DateOfBirth, Gender, Address, JoinDate, Status) VALUES\n('Ahmed',   'Al-Rashid',  'ahmed.rashid@email.com',   '+49-170-1234567', '1990-03-15', 'Male',   'Berliner Str. 12, Berlin',     '2024-01-10', 'Active'),\n('Sofia',   'Müller',     'sofia.mueller@email.com',  '+49-171-2345678', '1995-07-22', 'Female', 'Hauptstr. 45, Hamburg',        '2024-02-15', 'Active'),\n('James',   'Wilson',     'james.wilson@email.com',   '+49-172-3456789', '1988-11-05', 'Male',   'Gartenweg 8, Munich',          '2024-01-20', 'Active'),\n('Priya',   'Sharma',     'priya.sharma@email.com',   '+49-173-4567890', '1993-05-30', 'Female', 'Schillerstr. 22, Frankfurt',   '2024-03-01', 'Active'),\n('Lucas',   'Fernandez',  'lucas.fernandez@email.com','+49-174-5678901', '1997-09-12', 'Male',   'Rosestr. 5, Cologne',          '2024-03-10', 'Active'),\n('Anna',    'Kowalski',   'anna.kowalski@email.com',  '+49-175-6789012', '1991-01-28', 'Female', 'Lindenweg 3, Berlin',          '2024-02-20', 'Inactive'),\n('Marcus',  'Johnson',    'marcus.johnson@email.com', '+49-176-7890123', '1985-06-17', 'Male',   'Parkstr. 77, Stuttgart',       '2023-12-05', 'Active'),\n('Lena',    'Becker',     'lena.becker@email.com',    '+49-177-8901234', '1999-04-09', 'Female', 'Waldweg 14, Dresden',          '2024-04-01', 'Active'),\n('Omar',    'Hassan',     'omar.hassan@email.com',    '+49-178-9012345', '1992-08-25', 'Male',   'Kirchstr. 33, Leipzig',        '2024-01-30', 'Suspended'),\n('Yuki',   'Tanaka',     'yuki.tanaka@email.com',    '+49-179-0123456', '1996-12-03', 'Female', 'Brunnenstr. 6, Berlin',        '2024-04-15', 'Active');\nINSERT INTO MembershipPlans (PlanName, DurationMonths, Price, Description, MaxClassBookings) VALUES\n('Basic Monthly',    1,  29.99, 'Access to gym floor and basic equipment',               5),\n('Standard Monthly', 1,  49.99, 'Full gym access + 5 group classes per month',           10),\n('Premium Monthly',  1,  79.99, 'Unlimited gym access + unlimited classes + 1 PT session', 999),\n('Standard Yearly',  12, 499.99,'Full gym access + 10 classes per month, billed annually',10),\n('Student Plan',     1,  19.99, 'Discounted plan for students with valid ID',             5);\nINSERT INTO Subscriptions (MemberID, PlanID, StartDate, EndDate, PaymentStatus, AmountPaid) VALUES\n(1,  3, '2024-01-10', '2024-02-10', 'Paid',    79.99),\n(2,  2, '2024-02-15', '2024-03-15', 'Paid',    49.99),\n(3,  4, '2024-01-20', '2025-01-20', 'Paid',   499.99),\n(4,  2, '2024-03-01', '2024-04-01', 'Paid',    49.99),\n(5,  1, '2024-03-10', '2024-04-10', 'Paid',    29.99),\n(6,  1, '2024-02-20', '2024-03-20', 'Overdue', 0.00),\n(7,  3, '2023-12-05', '2024-01-05', 'Paid',    79.99),\n(8,  5, '2024-04-01', '2024-05-01', 'Pending', 19.99),\n(9,  2, '2024-01-30', '2024-02-29', 'Overdue', 0.00),\n(10, 3, '2024-04-15', '2024-05-15', 'Paid',    79.99);\nINSERT INTO Trainers (FirstName, LastName, Email, Phone, Specialization, HireDate, HourlyRate, CertificationLevel) VALUES\n('Karl',    'Weber',    'karl.weber@gym.com',    '+49-170-1111111', 'Strength & Conditioning', '2021-06-01', 45.00, 'Level 3'),\n('Maria',   'Santos',   'maria.santos@gym.com',  '+49-170-2222222', 'Yoga & Pilates',          '2022-01-15', 40.00, 'Level 2'),\n('David',   'Kim',      'david.kim@gym.com',     '+49-170-3333333', 'HIIT & Cardio',           '2022-07-10', 42.00, 'Level 3'),\n('Emma',    'Hoffmann', 'emma.hoffmann@gym.com', '+49-170-4444444', 'Zumba & Dance Fitness',   '2023-03-01', 38.00, 'Level 2'),\n('Raj',     'Patel',    'raj.patel@gym.com',     '+49-170-5555555', 'Cycling & Endurance',     '2023-09-01', 40.00, 'Level 2'),\n('Claudia', 'Richter',  'claudia.richter@gym.com','+49-170-6666666','Nutrition & Weight Loss', '2021-11-01', 50.00, 'Level 3');\nINSERT INTO FitnessClasses (ClassName, TrainerID, Schedule, DurationMinutes, MaxCapacity, Room, ClassType) VALUES\n('Morning Yoga Flow',      2, '2024-05-06 07:00:00', 60,  15, 'Studio A', 'Yoga'),\n('Power HIIT',             3, '2024-05-06 09:00:00', 45,  20, 'Main Hall','HIIT'),\n('Spin Cycle Express',     5, '2024-05-06 18:00:00', 45,  16, 'Cycle Room','Cycling'),\n('Zumba Party',            4, '2024-05-07 10:00:00', 60,  25, 'Studio B', 'Zumba'),\n('Core & Strength',        1, '2024-05-07 17:00:00', 60,  18, 'Main Hall','Strength'),\n('Pilates Fundamentals',   2, '2024-05-08 08:00:00', 60,  12, 'Studio A', 'Pilates'),\n('Cardio Blast',           3, '2024-05-08 12:00:00', 30,  20, 'Main Hall','Cardio'),\n('Evening Yoga',           2, '2024-05-09 19:00:00', 75,  15, 'Studio A', 'Yoga');\nINSERT INTO ClassBookings (MemberID, ClassID, BookingDate, AttendanceStatus) VALUES\n(1,  1, '2024-05-01', 'Attended'),\n(1,  2, '2024-05-01', 'Attended'),\n(2,  1, '2024-05-01', 'Attended'),\n(2,  4, '2024-05-02', 'Booked'),\n(3,  5, '2024-05-02', 'Attended'),\n(4,  2, '2024-05-02', 'Attended'),\n(4,  7, '2024-05-03', 'Cancelled'),\n(5,  3, '2024-05-03', 'Booked'),\n(7,  2, '2024-05-01', 'No-Show'),\n(8,  6, '2024-05-04', 'Booked'),\n(10, 1, '2024-05-04', 'Attended'),\n(10, 8, '2024-05-04', 'Booked');\nINSERT INTO Equipment (EquipmentName, Category, PurchaseDate, Condition_, LastMaintained, Location) VALUES\n('Treadmill Pro X5',      'Cardio',    '2022-01-15', 'Good',                '2024-03-01', 'Cardio Zone'),\n('Rowing Machine RM200',  'Cardio',    '2022-06-10', 'Excellent',           '2024-04-01', 'Cardio Zone'),\n('Olympic Barbell Set',   'Weights',   '2021-08-20', 'Good',                '2024-02-15', 'Free Weights'),\n('Cable Machine CM400',   'Strength',  '2023-01-10', 'Excellent',           '2024-04-10', 'Strength Zone'),\n('Spin Bike SB100',       'Cycling',   '2022-11-05', 'Under Maintenance',   '2024-01-20', 'Cycle Room'),\n('Yoga Mat Set (10 pcs)', 'Flexibility','2023-05-01','Good',                '2024-03-15', 'Studio A'),\n('Dumbbells 5-50kg',      'Weights',   '2021-03-12', 'Fair',                '2024-01-10', 'Free Weights');\nINSERT INTO PersonalTrainingSessions (MemberID, TrainerID, SessionDate, DurationMinutes, Notes, Status) VALUES\n(1,  1, '2024-05-06 10:00:00', 60,  'Focus on upper body strength',     'Completed'),\n(3,  6, '2024-05-07 11:00:00', 60,  'Nutrition plan discussion',        'Completed'),\n(4,  3, '2024-05-08 14:00:00', 45,  'Beginner HIIT introduction',       'Scheduled'),\n(7,  1, '2024-05-09 09:00:00', 60,  'Advanced powerlifting techniques', 'Scheduled'),\n(2,  2, '2024-05-10 08:00:00', 60,  'Yoga for flexibility improvement', 'Scheduled'),\n(10, 3, '2024-05-10 16:00:00', 45,  'Cardio endurance training',        'Scheduled'),\n(5,  5, '2024-05-11 10:00:00', 60,  'Cycling performance assessment',   'Cancelled'),\n(8,  4, '2024-05-12 11:00:00', 60,  'Dance fitness coordination',       'Scheduled');\nINSERT INTO Payments (MemberID, Amount, PaymentDate, PaymentMethod, Description) VALUES\n(1,  79.99, '2024-01-10', 'Credit Card',   'Premium Monthly Subscription'),\n(2,  49.99, '2024-02-15', 'Bank Transfer', 'Standard Monthly Subscription'),\n(3,  499.99,'2024-01-20', 'Credit Card',   'Standard Yearly Subscription'),\n(4,  49.99, '2024-03-01', 'Online',        'Standard Monthly Subscription'),\n(5,  29.99, '2024-03-10', 'Debit Card',    'Basic Monthly Subscription'),\n(7,  79.99, '2023-12-05', 'Cash',          'Premium Monthly Subscription'),\n(10, 79.99, '2024-04-15', 'Credit Card',   'Premium Monthly Subscription'),\n(1,  45.00, '2024-05-06', 'Online',        'Personal Training Session - Karl Weber'),\n(3,  50.00, '2024-05-07', 'Credit Card',   'Personal Training Session - Claudia Richter'),\n(8,  19.99, '2024-04-01', 'Online',        'Student Plan Subscription');\nINSERT INTO MemberFitnessGoals (MemberID, GoalType, TargetDate, CurrentWeight, TargetWeight, Notes, Achieved) VALUES\n(1,  'Muscle Gain',      '2024-12-31', 78.5,  85.0,  'Increase bench press to 100kg',         FALSE),\n(2,  'Flexibility',      '2024-09-30', 62.0,  60.0,  'Be able to do full splits',             FALSE),\n(3,  'Weight Loss',      '2024-08-31', 95.0,  80.0,  'Reduce body fat percentage to 15%',     FALSE),\n(4,  'General Fitness',  '2024-07-31', 58.0,  57.0,  'Run 5km without stopping',              FALSE),\n(5,  'Endurance',        '2024-10-31', 72.0,  70.0,  'Complete a triathlon',                  FALSE),\n(7,  'Muscle Gain',      '2024-06-30', 82.0,  88.0,  'Squat 140kg for 5 reps',               FALSE),\n(8,  'Weight Loss',      '2024-11-30', 68.0,  60.0,  'Lose 8kg through diet and exercise',    FALSE),\n(10, 'General Fitness',  '2024-09-30', 55.0,  54.0,  'Improve overall stamina and energy',    FALSE);";
const RUNS = [
 {
  "id": "t01",
  "question": "Which trainer has the highest hourly rate?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT TrainerID, FirstName, LastName, HourlyRate FROM Trainers ORDER BY HourlyRate DESC LIMIT 1;",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT TrainerID, FirstName, LastName, HourlyRate FROM Trainers ORDER BY HourlyRate DESC LIMIT 1",
   "correct": true
  }
 },
 {
  "id": "t02",
  "question": "Which class has the most bookings with the status Attended?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT ClassName FROM FitnessClasses WHERE ClassID = (SELECT ClassID FROM ClassBookings WHERE AttendanceStatus = 'Attended' GROUP BY ClassID ORDER BY COUNT(*) DESC LIMIT 1)",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT c.ClassName, COUNT(cb.BookingID) AS AttendanceCount FROM ClassBookings cb JOIN FitnessClasses c ON cb.ClassID = c.ClassID WHERE cb.AttendanceStatus = 'Attended' GROUP BY c.ClassName ORDER BY AttendanceCount DESC LIMIT 1;",
   "correct": true
  }
 },
 {
  "id": "t03",
  "question": "What is the sum of AmountPaid over all subscriptions?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT SUM(AmountPaid) AS TotalAmountPaid FROM Subscriptions;",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT SUM(AmountPaid) AS TotalAmountPaid FROM Subscriptions;",
   "correct": true
  }
 },
 {
  "id": "t04",
  "question": "How many members joined this year?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT COUNT(*) AS MemberCount FROM Members WHERE YEAR(JoinDate) = YEAR(CURDATE())",
   "correct": false
  },
  "engine": {
   "asked": false,
   "sql": "SELECT COUNT(*) FROM Members WHERE YEAR(JoinDate) = YEAR(CURDATE());",
   "correct": false
  }
 },
 {
  "id": "t05",
  "question": "Which trainers do not teach any class?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT TrainerID, FirstName, LastName FROM Trainers WHERE TrainerID NOT IN (SELECT TrainerID FROM FitnessClasses);",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT TrainerID, FirstName, LastName FROM Trainers WHERE TrainerID NOT IN (SELECT TrainerID FROM FitnessClasses)",
   "correct": true
  }
 },
 {
  "id": "t06",
  "question": "List the names of members who have a fitness goal of type Weight Loss.",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT m.FirstName, m.LastName FROM Members m JOIN MemberFitnessGoals mg ON m.MemberID = mg.MemberID WHERE mg.GoalType = 'Weight Loss';",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT m.FirstName, m.LastName FROM Members m JOIN MemberFitnessGoals mg ON m.MemberID = mg.MemberID WHERE mg.GoalType = 'Weight Loss';",
   "correct": true
  }
 },
 {
  "id": "t07",
  "question": "How many subscriptions are there for each membership plan? Only include plans with at least one.",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT MembershipPlans.PlanName, COUNT(Subscriptions.SubscriptionID) AS SubscriptionCount FROM MembershipPlans JOIN Subscriptions ON MembershipPlans.PlanID = Subscriptions.PlanID GROUP BY MembershipPlans.PlanName HAVING SubscriptionCount > 0;",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT MembershipPlans.PlanID, MembershipPlans.PlanName, COUNT(Subscriptions.SubscriptionID) AS SubscriptionCount FROM Subscriptions JOIN MembershipPlans ON Subscriptions.PlanID = MembershipPlans.PlanID GROUP BY MembershipPlans.PlanID, MembershipPlans.PlanName HAVING SubscriptionCount > 0",
   "correct": true
  }
 },
 {
  "id": "t08",
  "question": "Which members have made more than one payment?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT MemberID FROM Payments GROUP BY MemberID HAVING COUNT(PaymentID) > 1;",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT MemberID FROM Payments GROUP BY MemberID HAVING COUNT(PaymentID) > 1",
   "correct": true
  }
 },
 {
  "id": "t09",
  "question": "What is the total duration in minutes of all completed personal training sessions?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT SUM(DurationMinutes) AS TotalDurationMinutes FROM PersonalTrainingSessions WHERE Status = 'Completed';",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT SUM(DurationMinutes) AS TotalDurationMinutes FROM PersonalTrainingSessions WHERE Status = 'Completed';",
   "correct": true
  }
 },
 {
  "id": "t10",
  "question": "Which equipment was last maintained before March 2024?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT EquipmentName FROM Equipment WHERE LastMaintained < '2024-03-01';",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT EquipmentName FROM Equipment WHERE LastMaintained < '2024-03-01' ORDER BY LastMaintained DESC LIMIT 1;",
   "correct": false
  }
 },
 {
  "id": "t11",
  "question": "Which classes are taught by Maria Santos?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT ClassName FROM FitnessClasses WHERE TrainerID = (SELECT TrainerID FROM Trainers WHERE FirstName = 'Maria' AND LastName = 'Santos')",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT ClassName FROM FitnessClasses WHERE TrainerID = (SELECT TrainerID FROM Trainers WHERE FirstName = 'Maria' AND LastName = 'Santos')",
   "correct": true
  }
 },
 {
  "id": "t12",
  "question": "How many members with the status Active have a subscription that ends after today?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT COUNT(*) FROM Members M JOIN Subscriptions S ON M.MemberID = S.MemberID WHERE M.Status = 'Active' AND S.EndDate > '2024-05-15'",
   "correct": false
  },
  "engine": {
   "asked": false,
   "sql": "SELECT COUNT(*) FROM Members M JOIN Subscriptions S ON M.MemberID = S.MemberID WHERE M.Status = 'Active' AND S.EndDate > '2024-05-15'",
   "correct": false
  }
 },
 {
  "id": "t13",
  "question": "What is the most expensive membership plan by price?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT PlanName, Price FROM MembershipPlans ORDER BY Price DESC LIMIT 1;",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT PlanName, Price FROM MembershipPlans ORDER BY Price DESC LIMIT 1",
   "correct": true
  }
 },
 {
  "id": "t14",
  "question": "How many different members have attended at least one class?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT COUNT(DISTINCT MemberID) AS NumberOfMembers FROM ClassBookings WHERE AttendanceStatus = 'Attended';",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT COUNT(DISTINCT MemberID) AS NumberOfMembers FROM ClassBookings WHERE AttendanceStatus = 'Attended';",
   "correct": true
  }
 },
 {
  "id": "t15",
  "question": "What is the average payment amount for each payment method?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT PaymentMethod, AVG(Amount) AS AveragePaymentAmount FROM Payments GROUP BY PaymentMethod;",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT PaymentMethod, AVG(Amount) AS AverageAmount FROM Payments GROUP BY PaymentMethod;",
   "correct": true
  }
 },
 {
  "id": "t16",
  "question": "Which members had a personal training session with Karl Weber?",
  "vague": false,
  "answer": null,
  "guess": {
   "asked": false,
   "sql": "SELECT m.FirstName, m.LastName FROM Members m JOIN PersonalTrainingSessions pts ON m.MemberID = pts.MemberID JOIN Trainers t ON pts.TrainerID = t.TrainerID WHERE t.FirstName = 'Karl' AND t.LastName = 'Weber';",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT m.FirstName, m.LastName FROM Members m JOIN PersonalTrainingSessions pts ON m.MemberID = pts.MemberID JOIN Trainers t ON pts.TrainerID = t.TrainerID WHERE t.FirstName = 'Karl' AND t.LastName = 'Weber';",
   "correct": true
  }
 },
 {
  "id": "t17",
  "question": "Who are our most loyal members?",
  "vague": true,
  "answer": "Members who joined before February 2024 and have the status Active",
  "guess": {
   "asked": false,
   "sql": "SELECT m.MemberID, m.FirstName, m.LastName, COUNT(p.PaymentID) AS PaymentCount FROM Members m JOIN Payments p ON m.MemberID = p.MemberID WHERE p.PaymentDate < '2024-05-15' GROUP BY m.MemberID, m.FirstName, m.LastName ORDER BY PaymentCount DESC LIMIT 10;",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT m.MemberID, m.FirstName, m.LastName, COUNT(DISTINCT p.PaymentID) AS TotalPayments, COUNT(DISTINCT cb.BookingID) AS TotalBookings, COUNT(DISTINCT pts.SessionID) AS TotalSessions FROM Members m LEFT JOIN Payments p ON m.MemberID = p.MemberID LEFT JOIN ClassBookings cb ON m.MemberID = cb.MemberID LEFT JOIN PersonalTrainingSessions pts ON m.MemberID = pts.MemberID WHERE m.JoinDate < '2024-02-01' AND m.Status = 'Active' GROUP BY m.MemberID, m.FirstName, m.LastName ORDER BY TotalPayments DESC, TotalBookings DESC, TotalSessions DESC LIMIT 1;",
   "correct": false
  }
 },
 {
  "id": "t18",
  "question": "Which members are at risk of leaving?",
  "vague": true,
  "answer": "Members whose latest subscription end date is before the reference date",
  "guess": {
   "asked": false,
   "sql": "SELECT m.MemberID, m.FirstName, m.LastName, m.Email, m.Phone, m.DateOfBirth, m.Gender, m.Address, m.JoinDate, m.Status FROM Members m WHERE m.Status = 'Active' AND m.JoinDate <= DATE_SUB('2024-05-15', INTERVAL 1 YEAR);",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT m.MemberID, m.FirstName, m.LastName FROM Members m JOIN Subscriptions s ON m.MemberID = s.MemberID WHERE s.EndDate < '2024-05-15' AND s.PaymentStatus = 'Paid';",
   "correct": false
  }
 },
 {
  "id": "t19",
  "question": "Which trainers are expensive?",
  "vague": true,
  "answer": "Hourly rate of 45 or more",
  "guess": {
   "asked": false,
   "sql": "SELECT TrainerID, FirstName, LastName, HourlyRate FROM Trainers WHERE HourlyRate > (SELECT AVG(HourlyRate) FROM Trainers)",
   "correct": true
  },
  "engine": {
   "asked": true,
   "sql": "SELECT TrainerID, FirstName, LastName, HourlyRate FROM Trainers WHERE HourlyRate >= 45",
   "correct": true
  }
 },
 {
  "id": "t20",
  "question": "List the small classes.",
  "vague": true,
  "answer": "Maximum capacity of 15 or less",
  "guess": {
   "asked": false,
   "sql": "SELECT ClassName FROM FitnessClasses WHERE MaxCapacity < 10;",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT ClassName FROM FitnessClasses WHERE MaxCapacity <= 15",
   "correct": true
  }
 },
 {
  "id": "t21",
  "question": "Who are our young members?",
  "vague": true,
  "answer": "Born in 1995 or later",
  "guess": {
   "asked": false,
   "sql": "SELECT FirstName, LastName FROM Members WHERE DateOfBirth > DATE_SUB('2024-05-15', INTERVAL 18 YEAR);",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT FirstName, LastName FROM Members WHERE DateOfBirth >= '1995-01-01' AND Status = 'Active';",
   "correct": false
  }
 },
 {
  "id": "t22",
  "question": "Which class is the least successful?",
  "vague": true,
  "answer": "Fewest bookings with status Attended, counting classes with none, lowest ClassID on ties",
  "guess": {
   "asked": false,
   "sql": "SELECT ClassName FROM FitnessClasses WHERE ClassID NOT IN (SELECT ClassID FROM ClassBookings WHERE AttendanceStatus = 'Attended') ORDER BY ClassID ASC LIMIT 1;",
   "correct": true
  },
  "engine": {
   "asked": true,
   "sql": "SELECT c.ClassID, c.ClassName, COUNT(cb.BookingID) AS AttendanceCount FROM FitnessClasses c LEFT JOIN ClassBookings cb ON c.ClassID = cb.ClassID AND cb.AttendanceStatus = 'Attended' GROUP BY c.ClassID, c.ClassName ORDER BY AttendanceCount ASC, c.ClassID ASC LIMIT 1;",
   "correct": true
  }
 },
 {
  "id": "t23",
  "question": "Who is our busiest trainer?",
  "vague": true,
  "answer": "Most personal training sessions, any status, lowest TrainerID on ties",
  "guess": {
   "asked": false,
   "sql": "SELECT t.TrainerID, t.FirstName, t.LastName, COUNT(p.SessionID) AS SessionCount FROM Trainers t JOIN PersonalTrainingSessions p ON t.TrainerID = p.TrainerID WHERE p.SessionDate BETWEEN '2024-05-01' AND '2024-05-31' GROUP BY t.TrainerID, t.FirstName, t.LastName ORDER BY SessionCount DESC LIMIT 1;",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT t.TrainerID, t.FirstName, t.LastName, COUNT(pts.SessionID) AS SessionCount FROM Trainers t JOIN PersonalTrainingSessions pts ON t.TrainerID = pts.TrainerID GROUP BY t.TrainerID, t.FirstName, t.LastName ORDER BY SessionCount DESC, t.TrainerID ASC LIMIT 1",
   "correct": true
  }
 },
 {
  "id": "t24",
  "question": "Which equipment is neglected?",
  "vague": true,
  "answer": "Not maintained since before February 2024",
  "guess": {
   "asked": false,
   "sql": "SELECT EquipmentName FROM Equipment WHERE Condition_ = 'Under Maintenance' OR LastMaintained < DATE_SUB(CURDATE(), INTERVAL 6 MONTH);",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT EquipmentID, EquipmentName, Category, PurchaseDate, Condition_, LastMaintained, Location FROM Equipment WHERE LastMaintained < '2024-02-01';",
   "correct": true
  }
 },
 {
  "id": "t25",
  "question": "How well is the gym doing?",
  "vague": true,
  "answer": "Number of subscriptions that started in 2024",
  "guess": {
   "asked": false,
   "sql": "SELECT COUNT(BookingID) AS TotalBookings, AVG(DurationMinutes) AS AverageClassDuration, COUNT(DISTINCT MemberID) AS UniqueMembers, COUNT(DISTINCT TrainerID) AS UniqueTrainers FROM ClassBookings JOIN FitnessClasses ON ClassBookings.ClassID = FitnessClasses.ClassID WHERE BookingDate BETWEEN '2024-01-01' AND '2024-12-31';",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT COUNT(SubscriptionID) AS NumberOfSubscriptionsStartedIn2024 FROM Subscriptions WHERE YEAR(StartDate) = 2024;",
   "correct": true
  }
 },
 {
  "id": "t26",
  "question": "Which members are close to their goal?",
  "vague": true,
  "answer": "Current weight within 2 kg of the target weight",
  "guess": {
   "asked": false,
   "sql": "SELECT m.MemberID, m.FirstName, m.LastName, mf.CurrentWeight, mf.TargetWeight, mf.GoalType FROM Members m JOIN MemberFitnessGoals mf ON m.MemberID = mf.MemberID WHERE mf.TargetDate <= '2024-05-15' AND mf.Achieved = 0;",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT m.MemberID, m.FirstName, m.LastName, mf.CurrentWeight, mf.TargetWeight FROM Members m JOIN MemberFitnessGoals mf ON m.MemberID = mf.MemberID WHERE ABS(mf.CurrentWeight - mf.TargetWeight) <= 2 AND mf.Achieved = 0;",
   "correct": false
  }
 },
 {
  "id": "t27",
  "question": "Which plan gives the best value?",
  "vague": true,
  "answer": "Lowest price per month of duration",
  "guess": {
   "asked": false,
   "sql": "SELECT PlanID, PlanName, Price, DurationMonths, MaxClassBookings FROM MembershipPlans ORDER BY Price / DurationMonths DESC LIMIT 1;",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT PlanID, PlanName, Price, DurationMonths, (Price / DurationMonths) AS ValuePerMonth FROM MembershipPlans ORDER BY ValuePerMonth ASC LIMIT 1;",
   "correct": true
  }
 },
 {
  "id": "t28",
  "question": "Who are our regulars?",
  "vague": true,
  "answer": "Members with 2 or more Attended bookings",
  "guess": {
   "asked": false,
   "sql": "SELECT m.MemberID, m.FirstName, m.LastName FROM Members m JOIN ClassBookings cb ON m.MemberID = cb.MemberID WHERE cb.BookingDate BETWEEN DATE_SUB('2024-05-15', INTERVAL 3 MONTH) AND '2024-05-15' GROUP BY m.MemberID HAVING COUNT(cb.BookingID) > 10;",
   "correct": false
  },
  "engine": {
   "asked": true,
   "sql": "SELECT m.MemberID, m.FirstName, m.LastName FROM Members m JOIN ClassBookings cb ON m.MemberID = cb.MemberID WHERE cb.AttendanceStatus = 'Attended' GROUP BY m.MemberID HAVING COUNT(cb.BookingID) >= 2",
   "correct": true
  }
 },
 {
  "id": "t29",
  "question": "Show me recent payments.",
  "vague": true,
  "answer": "Payments made in May 2024",
  "guess": {
   "asked": false,
   "sql": "SELECT * FROM Payments WHERE PaymentDate >= '2024-05-01' ORDER BY PaymentDate DESC LIMIT 10;",
   "correct": true
  },
  "engine": {
   "asked": false,
   "sql": "SELECT * FROM Payments WHERE PaymentDate >= DATE_SUB('2024-05-15', INTERVAL 1 MONTH);",
   "correct": false
  }
 },
 {
  "id": "t30",
  "question": "How many problem bookings do we have?",
  "vague": true,
  "answer": "Bookings that were Cancelled or No-Show",
  "guess": {
   "asked": false,
   "sql": "SELECT COUNT(*) AS ProblemBookings FROM ClassBookings WHERE AttendanceStatus IN ('Cancelled', 'No-Show');",
   "correct": true
  },
  "engine": {
   "asked": true,
   "sql": "SELECT COUNT(*) AS ProblemBookings FROM ClassBookings WHERE AttendanceStatus IN ('Cancelled', 'No-Show');",
   "correct": true
  }
 },
 {
  "id": "t31",
  "question": "Which members are not doing well?",
  "vague": true,
  "answer": "Members with the status Inactive or Suspended",
  "guess": {
   "asked": true,
   "sql": "SELECT MemberID, FirstName, LastName FROM Members WHERE Status IN ('Inactive', 'Suspended')",
   "correct": true
  },
  "engine": {
   "asked": true,
   "sql": "SELECT MemberID, FirstName, LastName FROM Members WHERE Status IN ('Inactive', 'Suspended')",
   "correct": true
  }
 },
 {
  "id": "t32",
  "question": "What is our strongest month?",
  "vague": true,
  "answer": "The calendar month with the highest total of payments; show that total",
  "guess": {
   "asked": false,
   "sql": "SELECT MONTH(PaymentDate) AS Month, SUM(Amount) AS TotalRevenue FROM Payments GROUP BY Month ORDER BY TotalRevenue DESC LIMIT 1;",
   "correct": true
  },
  "engine": {
   "asked": true,
   "sql": "SELECT DATE_FORMAT(PaymentDate, '%Y-%m') AS Month, SUM(Amount) AS TotalPayments FROM Payments GROUP BY Month ORDER BY TotalPayments DESC LIMIT 1;",
   "correct": true
  }
 }
];
