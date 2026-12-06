import "dotenv/config";
import { connectDB, closeDB } from "../src/config/db.js";
import { getDoctorCollection, ensureDoctorIndexes } from "../src/models/Doctor.js";
import { getPatientCollection, ensurePatientIndexes } from "../src/models/Patient.js";

function daysAgo(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

const DEMO_DOCTORS = [
  {
    name: "Dr. Sarah Ahmed",
    specialization: "Cardiology",
    hospital: "Dhaka Medical Center",
    phone: "+880 1711-234501",
    email: "sarah.ahmed@doctortracker.com",
    daysBack: 24,
  },
  {
    name: "Dr. Tanvir Hasan",
    specialization: "Neurology",
    hospital: "Square Hospital",
    phone: "+880 1711-234502",
    email: "tanvir.hasan@doctortracker.com",
    daysBack: 21,
  },
  {
    name: "Dr. Nusrat Jahan",
    specialization: "Pediatrics",
    hospital: "United Hospital",
    phone: "+880 1711-234503",
    email: "nusrat.jahan@doctortracker.com",
    daysBack: 18,
  },
  {
    name: "Dr. Mahmudul Karim",
    specialization: "Orthopedics",
    hospital: "Evercare Hospital",
    phone: "+880 1711-234504",
    email: "mahmudul.karim@doctortracker.com",
    daysBack: 15,
  },
  {
    name: "Dr. Farhana Rahman",
    specialization: "Dermatology",
    hospital: "Square Hospital",
    phone: "+880 1711-234505",
    email: "farhana.rahman@doctortracker.com",
    daysBack: 12,
  },
  {
    name: "Dr. Rafiqul Islam",
    specialization: "Internal Medicine",
    hospital: "Dhaka Medical Center",
    phone: "+880 1711-234506",
    email: "rafiqul.islam@doctortracker.com",
    daysBack: 9,
  },
  {
    name: "Dr. Ayesha Siddiqua",
    specialization: "Cardiology",
    hospital: "United Hospital",
    phone: "+880 1711-234507",
    email: "ayesha.siddiqua@doctortracker.com",
    daysBack: 5,
  },
  {
    name: "Dr. Kamrul Chowdhury",
    specialization: "Ophthalmology",
    hospital: "Evercare Hospital",
    phone: "+880 1711-234508",
    email: "kamrul.chowdhury@doctortracker.com",
    daysBack: 2,
  },
];

const DEMO_PATIENTS = [
  { name: "Rahim Uddin", age: 54, gender: "Male", phone: "+880 1811-100001", condition: "Hypertension", notes: "BP monitoring every 2 weeks", doctorIdx: 0, daysBack: 22 },
  { name: "Fatema Begum", age: 61, gender: "Female", phone: "+880 1811-100002", condition: "Arrhythmia", notes: "ECG scheduled next month", doctorIdx: 0, daysBack: 19 },
  { name: "Kamal Hossain", age: 48, gender: "Male", phone: "+880 1811-100003", condition: "Hypertension", notes: "Low-sodium diet advised", doctorIdx: 0, daysBack: 14 },
  { name: "Salma Akter", age: 57, gender: "Female", phone: "+880 1811-100004", condition: "Coronary Artery Disease", notes: "Post-angioplasty follow-up", doctorIdx: 0, daysBack: 6 },
  { name: "Nayeem Mia", age: 36, gender: "Male", phone: "+880 1811-100005", condition: "Hypertension", notes: "Initial medication started", doctorIdx: 0, daysBack: 1 },

  { name: "Sadia Afrin", age: 29, gender: "Female", phone: "+880 1811-100006", condition: "Migraine", notes: "Trigger diary requested", doctorIdx: 1, daysBack: 20 },
  { name: "Tariqul Alam", age: 65, gender: "Male", phone: "+880 1811-100007", condition: "Neuropathy", notes: "Nerve conduction test done", doctorIdx: 1, daysBack: 15 },
  { name: "Roksana Parvin", age: 42, gender: "Female", phone: "+880 1811-100008", condition: "Migraine", notes: "Responded well to therapy", doctorIdx: 1, daysBack: 8 },
  { name: "Imran Kabir", age: 51, gender: "Male", phone: "+880 1811-100009", condition: "Epilepsy", notes: "Stable on current dosage", doctorIdx: 1, daysBack: 3 },

  { name: "Arafat Rahman", age: 7, gender: "Male", phone: "+880 1811-100010", condition: "Asthma", notes: "Inhaler technique reviewed", doctorIdx: 2, daysBack: 17 },
  { name: "Maliha Tabassum", age: 5, gender: "Female", phone: "+880 1811-100011", condition: "Seasonal Flu", notes: "Hydration and rest", doctorIdx: 2, daysBack: 11 },
  { name: "Zayan Ahmed", age: 9, gender: "Male", phone: "+880 1811-100012", condition: "Asthma", notes: "Allergy panel pending", doctorIdx: 2, daysBack: 4 },
  { name: "Tasnima Noor", age: 3, gender: "Female", phone: "+880 1811-100013", condition: "Ear Infection", notes: "7-day course prescribed", doctorIdx: 2, daysBack: 1 },

  { name: "Shakil Mahmud", age: 33, gender: "Male", phone: "+880 1811-100014", condition: "Knee Injury", notes: "Physiotherapy twice weekly", doctorIdx: 3, daysBack: 14 },
  { name: "Hasina Khatun", age: 62, gender: "Female", phone: "+880 1811-100015", condition: "Osteoarthritis", notes: "Joint supplement started", doctorIdx: 3, daysBack: 9 },
  { name: "Babul Sarker", age: 45, gender: "Male", phone: "+880 1811-100016", condition: "Lower Back Pain", notes: "MRI reviewed, no surgery needed", doctorIdx: 3, daysBack: 2 },

  { name: "Mitu Akhter", age: 26, gender: "Female", phone: "+880 1811-100017", condition: "Eczema", notes: "Topical cream prescribed", doctorIdx: 4, daysBack: 11 },
  { name: "Sajidul Haque", age: 31, gender: "Male", phone: "+880 1811-100018", condition: "Dermatitis", notes: "Follow-up in 3 weeks", doctorIdx: 4, daysBack: 5 },

  { name: "Anwar Hossain", age: 58, gender: "Male", phone: "+880 1811-100019", condition: "Type 2 Diabetes", notes: "HbA1c improving", doctorIdx: 5, daysBack: 8 },
  { name: "Jahanara Begum", age: 53, gender: "Female", phone: "+880 1811-100020", condition: "Type 2 Diabetes", notes: "Diet plan updated", doctorIdx: 5, daysBack: 6 },
  { name: "Mizanur Rahman", age: 47, gender: "Male", phone: "+880 1811-100021", condition: "Hypertension", notes: "Routine annual checkup", doctorIdx: 5, daysBack: 3 },
  { name: "Rehana Sultana", age: 49, gender: "Female", phone: "+880 1811-100022", condition: "Type 2 Diabetes", notes: "Fasting glucose normal", doctorIdx: 5, daysBack: 0 },

  { name: "Ashraf Ali", age: 60, gender: "Male", phone: "+880 1811-100023", condition: "Hypertension", notes: "Stress test normal", doctorIdx: 6, daysBack: 4 },
  { name: "Nasrin Akter", age: 44, gender: "Female", phone: "+880 1811-100024", condition: "Arrhythmia", notes: "Holter monitor complete", doctorIdx: 6, daysBack: 2 },
  { name: "Faruk Ahmed", age: 55, gender: "Male", phone: "+880 1811-100025", condition: "Hypertension", notes: "Follow-up in 1 month", doctorIdx: 6, daysBack: 0 },

  { name: "Rina Das", age: 39, gender: "Female", phone: "+880 1811-100026", condition: "Dry Eye Syndrome", notes: "Lubricating drops advised", doctorIdx: 7, daysBack: 1 },
  { name: "Sohel Rana", age: 67, gender: "Male", phone: "+880 1811-100027", condition: "Cataract", notes: "Pre-op evaluation done", doctorIdx: 7, daysBack: 0 },
];

async function seedDemoData() {
  try {
    await connectDB();
    await Promise.all([ensureDoctorIndexes(), ensurePatientIndexes()]);

    const doctorsCol = getDoctorCollection();
    const patientsCol = getPatientCollection();

    const existingCount = await doctorsCol.countDocuments();
    if (existingCount > 0) {
      console.log(`Database already has ${existingCount} doctor(s). Skipping demo seed.`);
      return;
    }

    const doctorDocs = DEMO_DOCTORS.map(({ daysBack, ...doc }) => {
      const createdAt = daysAgo(daysBack);
      return { ...doc, createdAt, updatedAt: createdAt };
    });

    const insertedDoctors = await doctorsCol.insertMany(doctorDocs);
    const doctorIds = Object.values(insertedDoctors.insertedIds);

    const patientDocs = DEMO_PATIENTS.map(({ doctorIdx, daysBack, ...pat }) => {
      const createdAt = daysAgo(daysBack);
      return {
        ...pat,
        doctorId: doctorIds[doctorIdx],
        createdAt,
        updatedAt: createdAt,
      };
    });

    await patientsCol.insertMany(patientDocs);

    console.log(
      `Demo data seeded: ${doctorDocs.length} doctors and ${patientDocs.length} patients.`
    );
  } catch (error) {
    console.error("Failed to seed demo data:", error.message);
    process.exitCode = 1;
  } finally {
    await closeDB();
  }
}

seedDemoData();
