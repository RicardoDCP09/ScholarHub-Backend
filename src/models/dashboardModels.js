import pool from "../config/db.js";

export const getAdminMetrics = async () => {
  const totalUsersRes = await pool.query('SELECT COUNT(*) AS cnt FROM "Usuario"');
  const totalUsers = Number(totalUsersRes.rows[0].cnt || 0);

  const rolesRes = await pool.query('SELECT rol, COUNT(*) AS cnt FROM "Usuario" GROUP BY rol');
  const roles = {};
  rolesRes.rows.forEach(r => { roles[r.rol] = Number(r.cnt); });

  const totalResourcesRes = await pool.query('SELECT COUNT(*) AS cnt FROM "Recurso"');
  const totalResources = Number(totalResourcesRes.rows[0].cnt || 0);

  const availableResourcesRes = await pool.query('SELECT COUNT(*) AS cnt FROM "Recurso" WHERE disponibilidad = true');
  const availableResources = Number(availableResourcesRes.rows[0].cnt || 0);

  const onLoanRes = await pool.query('SELECT COUNT(DISTINCT id_recurso) AS cnt FROM "Prestamo" WHERE lower(coalesce(estado,\'\')) = $1', ['activo']);
  const onLoan = Number(onLoanRes.rows[0].cnt || 0);

  const activeLoansRes = await pool.query('SELECT COUNT(*) AS cnt FROM "Prestamo" WHERE lower(coalesce(estado,\'\')) = $1', ['activo']);
  const activeLoans = Number(activeLoansRes.rows[0].cnt || 0);

  const loansDueSoonRes = await pool.query("SELECT COUNT(*) AS cnt FROM \"Prestamo\" WHERE lower(coalesce(estado,\'\')) = $1 AND fecha_fin <= CURRENT_DATE + INTERVAL '7 days'", ['activo']);
  const loansDueSoon = Number(loansDueSoonRes.rows[0].cnt || 0);

  const pendingRes = await pool.query('SELECT COUNT(*) AS cnt FROM "Prestamo" WHERE lower(coalesce(estado,\'\')) LIKE $1', ['%pend%']);
  const pending = Number(pendingRes.rows[0].cnt || 0);

  const urgentRes = await pool.query('SELECT COUNT(*) AS cnt FROM "Prestamo" WHERE lower(coalesce(estado,\'\')) LIKE $1', ['%urg%']);
  const urgent = Number(urgentRes.rows[0].cnt || 0);

  return {
    totalUsers,
    roles,
    totalResources,
    availableResources,
    resourcesByStatus: { available: availableResources, onLoan, maintenance: Math.max(0, totalResources - availableResources - onLoan) },
    activeLoans,
    loansDueSoon,
    pendingRequests: pending,
    urgentRequests: urgent
  };
};

export const getTeacherMetrics = async (teacherId) => {
  const tesisRes = await pool.query(
    `WITH tutorias AS (
        SELECT DISTINCT inv.id_investigacion
        FROM "Investigacion" inv
        WHERE inv.tutor_id = $1

        UNION

        SELECT DISTINCT ui.id_investigacion
        FROM "Usuario_Investigacion" ui
        WHERE ui.id_usuario = $1 AND lower(coalesce(ui.rol,'') ) = 'tutor'
    )
    SELECT COUNT(*) AS cnt FROM tutorias`,
    [teacherId]
  );
  const tesisACargo = Number(tesisRes.rows[0]?.cnt || 0);

  const studentsRes = await pool.query(
    `WITH tutorias AS (
        SELECT DISTINCT inv.id_investigacion
        FROM "Investigacion" inv
        WHERE inv.tutor_id = $1

        UNION

        SELECT DISTINCT ui.id_investigacion
        FROM "Usuario_Investigacion" ui
        WHERE ui.id_usuario = $1 AND lower(coalesce(ui.rol,'') ) = 'tutor'
    ), estudiantes AS (
        SELECT DISTINCT inv.id_usuario AS estudiante_id
        FROM tutorias t
        JOIN "Investigacion" inv ON inv.id_investigacion = t.id_investigacion
        WHERE inv.id_usuario IS NOT NULL

        UNION

        SELECT DISTINCT ui.id_usuario AS estudiante_id
        FROM tutorias t
        JOIN "Usuario_Investigacion" ui ON ui.id_investigacion = t.id_investigacion
        WHERE lower(coalesce(ui.rol,'') ) = 'estudiante'
    )
    SELECT COUNT(*) AS cnt FROM estudiantes`,
    [teacherId]
  );
  const students = Number(studentsRes.rows[0]?.cnt || 0);

  const completedRes = await pool.query(
    `WITH tutorias AS (
        SELECT DISTINCT inv.id_investigacion
        FROM "Investigacion" inv
        WHERE inv.tutor_id = $1

        UNION

        SELECT DISTINCT ui.id_investigacion
        FROM "Usuario_Investigacion" ui
        WHERE ui.id_usuario = $1 AND lower(coalesce(ui.rol,'') ) = 'tutor'
    )
    SELECT COUNT(*) AS cnt
    FROM "Investigacion" inv
    WHERE inv.id_investigacion IN (SELECT id_investigacion FROM tutorias)
      AND lower(coalesce(inv.estado,'')) IN ('aprobado_admin','aprobado','culminado')`,
    [teacherId]
  );
  const tesisCompletadas = Number(completedRes.rows[0]?.cnt || 0);

  return { tesisACargo, students, tesisCompletadas };
};

export const getStudentMetrics = async (studentId) => {
  const activeLoansRes = await pool.query('SELECT COUNT(*) AS cnt FROM "Prestamo" WHERE id_usuario = $1 AND lower(coalesce(estado,\'\')) = $2', [studentId, 'activo']);
  const activeLoans = Number(activeLoansRes.rows[0].cnt || 0);

  const projectsRes = await pool.query(
    `WITH proyectos AS (
        SELECT DISTINCT inv.id_investigacion
        FROM "Investigacion" inv
        WHERE inv.id_usuario = $1

        UNION

        SELECT DISTINCT ui.id_investigacion
        FROM "Usuario_Investigacion" ui
        WHERE ui.id_usuario = $1 AND lower(coalesce(ui.rol,'') ) = 'estudiante'
    )
    SELECT COUNT(*) AS cnt FROM proyectos`,
    [studentId]
  );
  const projects = Number(projectsRes.rows[0].cnt || 0);

  const nextDueRes = await pool.query('SELECT fecha_fin FROM "Prestamo" WHERE id_usuario = $1 AND lower(coalesce(estado,\'\')) = $2 ORDER BY fecha_fin ASC LIMIT 1', [studentId, 'activo']);
  const nextDue = nextDueRes.rows[0]?.fecha_fin || null;

  return { activeLoans, projectsInCourse: projects, nextDue };
};
