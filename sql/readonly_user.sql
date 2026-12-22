-- The app connects as this user, so MySQL itself refuses writes, file access and
-- reading other databases, whatever SQL the LLM produces.
CREATE USER IF NOT EXISTS 'gym_reader'@'%' IDENTIFIED BY 'gym_reader';
GRANT SELECT ON GymManagementDB.* TO 'gym_reader'@'%';
