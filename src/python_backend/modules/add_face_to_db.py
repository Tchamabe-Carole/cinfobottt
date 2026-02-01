import cv2
import face_recognition
import sqlite3
import numpy as np

DB_PATH = "/mnt/data/face_recognition_attendance.db"

def add_face(name, label):
    cap = cv2.VideoCapture(0)
    print("Press SPACE to capture a face, ESC to quit.")
    while True:
        ret, frame = cap.read()
        if not ret:
            continue
        cv2.imshow("Add Face", frame)
        key = cv2.waitKey(1)
        if key == 27:  # ESC
            break
        if key == 32:  # SPACE
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            boxes = face_recognition.face_locations(rgb)
            if len(boxes) == 1:
                encoding = face_recognition.face_encodings(rgb, boxes)[0]
                conn = sqlite3.connect(DB_PATH)
                cursor = conn.cursor()
                cursor.execute(
                    "INSERT INTO users (name, label, encoding) VALUES (?, ?, ?)",
                    (name, label, encoding.tobytes())
                )
                conn.commit()
                conn.close()
                print(f"Face for '{name}' added to database.")
                break
            else:
                print("Make sure exactly one face is visible!")
    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    name = input("Enter person's name: ")
    add_face(name, name)  # Use name as label, or generate a label if you want