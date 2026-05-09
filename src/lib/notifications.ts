// src/lib/notifications.ts
// Sends email updates to parents via EmailJS (free tier: 200 emails/month).
// Setup: https://www.emailjs.com/ → create account → create service → create template

const EMAILJS_SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || 'YOUR_SERVICE_ID';
const EMAILJS_TEMPLATE_ID_ATTENDANCE = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ATT || 'YOUR_TEMPLATE_ID';
const EMAILJS_TEMPLATE_ID_MARKS = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_MARKS || 'YOUR_TEMPLATE_ID_MARKS';
const EMAILJS_PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || 'YOUR_PUBLIC_KEY';

interface AttendanceNotificationData {
  parentName: string;
  parentEmail: string;
  studentName: string;
  status: 'Present' | 'Absent';
  date: string;
  className: string;
}

interface MarksNotificationData {
  parentName: string;
  parentEmail: string;
  studentName: string;
  subject: string;
  obtainedMarks: number;
  totalMarks: number;
  date: string;
  className: string;
  remarks?: string;
}

// Send attendance notification to parent email
export async function sendAttendanceNotification(data: AttendanceNotificationData): Promise<void> {
  if (!data.parentEmail) return;

  const templateParams = {
    to_name: data.parentName,
    to_email: data.parentEmail,
    student_name: data.studentName,
    status: data.status,
    date: data.date,
    class_name: data.className,
    message:
      data.status === 'Present'
        ? `${data.studentName} was marked PRESENT in ${data.className} on ${data.date}.`
        : `${data.studentName} was marked ABSENT in ${data.className} on ${data.date}. Please ensure regular attendance.`,
  };

  // Dynamically import emailjs to avoid SSR issues
  const emailjs = await import('emailjs-com');
  await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID_ATTENDANCE, templateParams, EMAILJS_PUBLIC_KEY);
}

// Send marks notification to parent email
export async function sendMarksNotification(data: MarksNotificationData): Promise<void> {
  if (!data.parentEmail) return;

  const percentage = Math.round((data.obtainedMarks / data.totalMarks) * 100);
  const grade =
    percentage >= 90 ? 'Excellent' :
    percentage >= 75 ? 'Good' :
    percentage >= 60 ? 'Average' :
    'Needs Improvement';

  const templateParams = {
    to_name: data.parentName,
    to_email: data.parentEmail,
    student_name: data.studentName,
    subject: data.subject,
    obtained_marks: data.obtainedMarks,
    total_marks: data.totalMarks,
    percentage,
    grade,
    date: data.date,
    class_name: data.className,
    remarks: data.remarks || '',
    message: `${data.studentName} scored ${data.obtainedMarks}/${data.totalMarks} (${percentage}%) in ${data.subject} test — ${grade}.`,
  };

  const emailjs = await import('emailjs-com');
  await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID_MARKS, templateParams, EMAILJS_PUBLIC_KEY);
}

// Bulk send attendance notifications (batched to avoid rate limits)
export async function sendBulkAttendanceNotifications(
  notifications: AttendanceNotificationData[]
): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;

  for (const notif of notifications) {
    try {
      await sendAttendanceNotification(notif);
      sent++;
      // Small delay between emails to avoid rate limiting
      await new Promise((r) => setTimeout(r, 300));
    } catch (err) {
      console.error('Failed to send notification to', notif.parentEmail, err);
      failed++;
    }
  }

  return { sent, failed };
}
