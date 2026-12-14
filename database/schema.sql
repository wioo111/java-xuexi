CREATE TABLE IF NOT EXISTS tf_student (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    password_hash CHAR(60) NOT NULL
);

CREATE TABLE IF NOT EXISTS tf_reading (
    student_id BIGINT NOT NULL,
    lesson VARCHAR(8) NOT NULL,
    revision INT NOT NULL,
    read_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (student_id, lesson, revision),
    FOREIGN KEY (student_id) REFERENCES tf_student(id)
);

CREATE TABLE IF NOT EXISTS tf_attempt (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    exercise VARCHAR(8) NOT NULL,
    revision INT NOT NULL,
    answer VARCHAR(64) NOT NULL,
    score INT NOT NULL,
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES tf_student(id),
    CHECK (score IN (0, 100))
);
