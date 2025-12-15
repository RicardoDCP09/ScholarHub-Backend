import { getAdminMetrics, getTeacherMetrics, getStudentMetrics } from '../models/dashboardModels.js';

export const adminDashboard = async (req, res) => {
  try {
    const data = await getAdminMetrics();
    return res.json(data);
  } catch (err) {
    console.error('Error adminDashboard', err);
    return res.status(500).json({ error: 'Error generando métricas del dashboard' });
  }
};

export const teacherDashboard = async (req, res) => {
  try {
    const teacherId = Number(req.params.id);
    if (!teacherId) return res.status(400).json({ error: 'ID de docente inválido' });
    const data = await getTeacherMetrics(teacherId);
    return res.json(data);
  } catch (err) {
    console.error('Error teacherDashboard', err);
    return res.status(500).json({ error: 'Error generando métricas para docente' });
  }
};

export const studentDashboard = async (req, res) => {
  try {
    const studentId = Number(req.params.id);
    if (!studentId) return res.status(400).json({ error: 'ID de estudiante inválido' });
    const data = await getStudentMetrics(studentId);
    return res.json(data);
  } catch (err) {
    console.error('Error studentDashboard', err);
    return res.status(500).json({ error: 'Error generando métricas para estudiante' });
  }
};
