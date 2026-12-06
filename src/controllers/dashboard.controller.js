import { getDoctorCollection } from "../models/Doctor.js";
import { getPatientCollection } from "../models/Patient.js";

function buildDateTimeline(days, doctorCountsByDate, patientCountsByDate) {
  const doctorMap = new Map(
    doctorCountsByDate.map((item) => [item._id, item.count])
  );
  const patientMap = new Map(
    patientCountsByDate.map((item) => [item._id, item.count])
  );

  const timeline = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    timeline.push({
      date: key,
      doctors: doctorMap.get(key) || 0,
      patients: patientMap.get(key) || 0,
    });
  }

  return timeline;
}

export async function getDashboardStats(req, res) {
  const { days } = req.validated.query;

  const sinceDate = new Date();
  sinceDate.setUTCHours(0, 0, 0, 0);
  sinceDate.setUTCDate(sinceDate.getUTCDate() - (days - 1));

  const doctorsCol = getDoctorCollection();
  const patientsCol = getPatientCollection();

  // Only 2 parallel MongoDB $facet aggregations instead of 9 separate round-trips
  const [[doctorFacet], [patientFacet]] = await Promise.all([
    doctorsCol
      .aggregate([
        {
          $facet: {
            total: [{ $count: "count" }],
            specializations: [
              { $group: { _id: "$specialization" } },
              { $match: { _id: { $nin: [null, ""] } } },
              { $count: "count" },
            ],
            patientsPerDoctor: [
              {
                $lookup: {
                  from: "patients",
                  let: { docId: "$_id" },
                  pipeline: [
                    { $match: { $expr: { $eq: ["$doctorId", "$$docId"] } } },
                    { $count: "count" },
                  ],
                  as: "patientStats",
                },
              },
              {
                $project: {
                  _id: 0,
                  id: { $toString: "$_id" },
                  name: 1,
                  specialization: 1,
                  patientCount: {
                    $ifNull: [{ $arrayElemAt: ["$patientStats.count", 0] }, 0],
                  },
                },
              },
              { $sort: { patientCount: -1, name: 1 } },
              { $limit: 10 },
            ],
            byDate: [
              { $match: { createdAt: { $gte: sinceDate } } },
              {
                $group: {
                  _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
            recent: [
              { $sort: { createdAt: -1 } },
              { $limit: 5 },
              {
                $project: {
                  _id: 0,
                  id: { $toString: "$_id" },
                  name: 1,
                  specialization: 1,
                  hospital: 1,
                  createdAt: 1,
                },
              },
            ],
          },
        },
      ])
      .toArray(),

    patientsCol
      .aggregate([
        {
          $facet: {
            total: [{ $count: "count" }],
            byDate: [
              { $match: { createdAt: { $gte: sinceDate } } },
              {
                $group: {
                  _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
            conditionBreakdown: [
              { $group: { _id: "$condition", count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
              { $limit: 8 },
              { $project: { _id: 0, condition: "$_id", count: 1 } },
            ],
            recent: [
              { $sort: { createdAt: -1 } },
              { $limit: 5 },
              {
                $lookup: {
                  from: "doctors",
                  localField: "doctorId",
                  foreignField: "_id",
                  as: "doctorInfo",
                },
              },
              {
                $project: {
                  _id: 0,
                  id: { $toString: "$_id" },
                  name: 1,
                  condition: 1,
                  age: 1,
                  gender: 1,
                  createdAt: 1,
                  doctorName: {
                    $ifNull: [
                      { $arrayElemAt: ["$doctorInfo.name", 0] },
                      "Unassigned",
                    ],
                  },
                },
              },
            ],
          },
        },
      ])
      .toArray(),
  ]);

  const totalDoctors = doctorFacet?.total?.[0]?.count ?? 0;
  const totalPatients = patientFacet?.total?.[0]?.count ?? 0;
  const totalSpecializations = doctorFacet?.specializations?.[0]?.count ?? 0;
  const avgPatientsPerDoctor =
    totalDoctors > 0 ? Number((totalPatients / totalDoctors).toFixed(1)) : 0;

  const dateStats = buildDateTimeline(
    days,
    doctorFacet?.byDate ?? [],
    patientFacet?.byDate ?? []
  );

  res.json({
    success: true,
    rangeDays: days,
    summary: {
      totalDoctors,
      totalPatients,
      avgPatientsPerDoctor,
      totalSpecializations,
    },
    patientsPerDoctor: doctorFacet?.patientsPerDoctor ?? [],
    dateStats,
    conditionBreakdown: patientFacet?.conditionBreakdown ?? [],
    recentDoctors: doctorFacet?.recent ?? [],
    recentPatients: patientFacet?.recent ?? [],
  });
}
