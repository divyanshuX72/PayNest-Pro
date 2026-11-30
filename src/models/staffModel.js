const { pool } = require('../config/db');

class StaffModel {
    static async findAll(adminId) {
        const [rows] = await pool.query(`
            SELECT 
                s.id as id,
                s.id as staff_id,
                p.id as payroll_id,
                s.employee_id,
                s.name,
                s.role,
                s.department,
                s.section,
                s.qualification,
                s.salary_type,
                p.payroll_month as month,
                p.basic,
                p.hra,
                p.da,
                p.allowance,
                p.pf,
                p.tax,
                p.working_days,
                p.cl_used as cl_taken,
                p.medical_used as medical_taken,
                p.personal_leave,
                p.cl_used,
                p.medical_used,
                p.gross_salary as gross,
                p.deduction,
                p.final_salary,
                p.payment_status,
                p.paid_date,
                p.paid_time,
                p.payroll_year,
                p.transaction_id,
                p.created_at
            FROM staff s
            LEFT JOIN (
                SELECT * FROM payroll 
                WHERE id IN (SELECT MAX(id) FROM payroll WHERE admin_id = ? GROUP BY staff_id)
            ) p ON p.staff_id = s.id
            WHERE s.admin_id = ?
            ORDER BY s.name ASC
        `, [adminId, adminId]);
        return rows;
    }

    static async findById(id, adminId) {
        const [rows] = await pool.query(`
            SELECT 
                s.id as id,
                s.id as staff_id,
                p.id as payroll_id,
                s.employee_id,
                s.name,
                s.role,
                s.department,
                s.section,
                s.qualification,
                s.salary_type,
                p.payroll_month as month,
                p.basic,
                p.hra,
                p.da,
                p.allowance,
                p.pf,
                p.tax,
                p.working_days,
                p.cl_used as cl_taken,
                p.medical_used as medical_taken,
                p.personal_leave,
                p.cl_used,
                p.medical_used,
                p.gross_salary as gross,
                p.deduction,
                p.final_salary,
                p.payment_status,
                p.paid_date,
                p.paid_time,
                p.payroll_year,
                p.transaction_id,
                p.created_at
            FROM staff s
            LEFT JOIN (
                SELECT * FROM payroll 
                WHERE id IN (SELECT MAX(id) FROM payroll WHERE admin_id = ? GROUP BY staff_id)
            ) p ON p.staff_id = s.id
            WHERE s.id = ? AND s.admin_id = ?
        `, [adminId, id, adminId]);
        return rows[0];
    }

    static async findByEmployeeId(empId, adminId) {
        const [rows] = await pool.query(
            'SELECT * FROM staff WHERE employee_id = ? AND admin_id = ?',
            [empId, adminId]
        );
        return rows[0];
    }

    static async findPayrollByStaffAndMonth(staffId, month, year, adminId) {
        const [rows] = await pool.query(
            'SELECT * FROM payroll WHERE staff_id = ? AND payroll_month = ? AND payroll_year = ? AND admin_id = ?',
            [staffId, month, year, adminId]
        );
        return rows[0];
    }

    static async getNextEmployeeId(adminId) {
        const [rows] = await pool.query(
            "SELECT employee_id FROM staff WHERE admin_id = ? AND employee_id LIKE 'EMP-%' ORDER BY id DESC LIMIT 1",
            [adminId]
        );
        if (rows.length === 0) return 'EMP-001';
        const last = rows[0].employee_id;
        const num = parseInt(last.replace('EMP-', '')) || 0;
        return 'EMP-' + String(num + 1).padStart(3, '0');
    }

    static async create(d, adminId) {
        if (!d.employee_id || d.employee_id.trim() === '') {
            d.employee_id = await this.getNextEmployeeId(adminId);
        }

        let staffId;
        const [existing] = await pool.query(
            'SELECT id FROM staff WHERE employee_id = ? AND admin_id = ?',
            [d.employee_id, adminId]
        );

        if (existing.length > 0) {
            staffId = existing[0].id;
            await pool.query(
                'UPDATE staff SET name=?, role=?, department=?, section=?, qualification=?, salary_type=? WHERE id=? AND admin_id=?',
                [d.name, d.role || '', d.department, d.section || '', d.qualification || '', d.salary_type || 'Monthly', staffId, adminId]
            );
        } else {
            const [result] = await pool.query(
                'INSERT INTO staff (admin_id, employee_id, name, role, department, section, qualification, salary_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [adminId, d.employee_id, d.name, d.role || '', d.department, d.section || '', d.qualification || '', d.salary_type || 'Monthly']
            );
            staffId = result.insertId;
        }

        const currentYear = new Date().getFullYear();

        const [payrolls] = await pool.query(
            'SELECT id FROM payroll WHERE staff_id = ? AND payroll_month = ? AND payroll_year = ? AND admin_id = ?',
            [staffId, d.month || 'Jan', currentYear, adminId]
        );

        const cl = d.cl_taken || d.cl_used || 0;
        const med = d.medical_taken || d.medical_used || 0;

        if (payrolls.length > 0) {
            await pool.query(`
                UPDATE payroll SET 
                basic=?, hra=?, da=?, allowance=?, pf=?, tax=?, working_days=?, 
                cl_used=?, medical_used=?, personal_leave=?, gross_salary=?, deduction=?, final_salary=?
                WHERE id=? AND admin_id=?
            `, [
                d.basic || 0, d.hra || 0, d.da || 0, d.allowance || 0, d.pf || 0, d.tax || 0,
                d.working_days || 30, cl, med, d.personal_leave || 0,
                d.gross || 0, d.deduction || 0, d.final_salary || 0, payrolls[0].id, adminId
            ]);
            return payrolls[0].id;
        } else {
            const [pResult] = await pool.query(`
                INSERT INTO payroll (
                    admin_id, staff_id, payroll_month, payroll_year, basic, hra, da, allowance, 
                    pf, tax, working_days, cl_used, medical_used, personal_leave, 
                    gross_salary, deduction, final_salary
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                adminId, staffId, d.month || 'Jan', currentYear,
                d.basic || 0, d.hra || 0, d.da || 0, d.allowance || 0,
                d.pf || 0, d.tax || 0, d.working_days || 30, cl, med, d.personal_leave || 0,
                d.gross || 0, d.deduction || 0, d.final_salary || 0
            ]);
            return pResult.insertId;
        }
    }

    static async update(staffId, d, adminId) {
        const empId = d.employee_id && d.employee_id.trim() !== '' ? d.employee_id : await this.getNextEmployeeId(adminId);
        const [staffUpdateResult] = await pool.query(
            'UPDATE staff SET employee_id=?, name=?, role=?, department=?, section=?, qualification=?, salary_type=? WHERE id=? AND admin_id=?',
            [empId, d.name, d.role || '', d.department, d.section || '', d.qualification || '', d.salary_type || 'Monthly', staffId, adminId]
        );

        if (staffUpdateResult.affectedRows === 0) return 0;

        const cl = d.cl_taken || d.cl_used || 0;
        const med = d.medical_taken || d.medical_used || 0;
        const currentYear = new Date().getFullYear();
        const month = d.month || 'Jan';

        const [payrolls] = await pool.query(
            'SELECT id FROM payroll WHERE staff_id=? AND payroll_month=? AND payroll_year=? AND admin_id=?',
            [staffId, month, currentYear, adminId]
        );

        if (payrolls.length > 0) {
            await pool.query(`
                UPDATE payroll SET 
                basic=?, hra=?, da=?, allowance=?, pf=?, tax=?, working_days=?, 
                cl_used=?, medical_used=?, personal_leave=?, gross_salary=?, deduction=?, final_salary=?
                WHERE id=? AND admin_id=?
            `, [
                d.basic || 0, d.hra || 0, d.da || 0, d.allowance || 0, d.pf || 0, d.tax || 0,
                d.working_days || 30, cl, med, d.personal_leave || 0,
                d.gross || 0, d.deduction || 0, d.final_salary || 0, payrolls[0].id, adminId
            ]);
        } else {
            await pool.query(`
                INSERT INTO payroll (
                    admin_id, staff_id, payroll_month, payroll_year, basic, hra, da, allowance, 
                    pf, tax, working_days, cl_used, medical_used, personal_leave, 
                    gross_salary, deduction, final_salary
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                adminId, staffId, month, currentYear,
                d.basic || 0, d.hra || 0, d.da || 0, d.allowance || 0,
                d.pf || 0, d.tax || 0, d.working_days || 30, cl, med, d.personal_leave || 0,
                d.gross || 0, d.deduction || 0, d.final_salary || 0
            ]);
        }

        return 1;
    }

    static async delete(staffId, adminId) {
        await pool.query('DELETE FROM payroll WHERE staff_id = ? AND admin_id = ?', [staffId, adminId]);
        const [result] = await pool.query('DELETE FROM staff WHERE id = ? AND admin_id = ?', [staffId, adminId]);
        return result.affectedRows;
    }

    static async deleteAll(adminId) {
        await pool.query('DELETE FROM salary_slips WHERE admin_id = ?', [adminId]);
        await pool.query('DELETE FROM payroll WHERE admin_id = ?', [adminId]);
        await pool.query('DELETE FROM activity_logs WHERE admin_id = ?', [adminId]);
        const [result] = await pool.query('DELETE FROM staff WHERE admin_id = ?', [adminId]);
        return result.affectedRows;
    }

    static async paySalary(staffId, adminId) {
        const [owner] = await pool.query('SELECT id FROM staff WHERE id = ? AND admin_id = ?', [staffId, adminId]);
        if (owner.length === 0) return 0;

        const date = new Date().toISOString().split('T')[0];
        const time = new Date().toTimeString().split(' ')[0];
        const currentYear = new Date().getFullYear();

        const [payrolls] = await pool.query(
            'SELECT id, payment_status FROM payroll WHERE staff_id=? AND admin_id=? ORDER BY id DESC LIMIT 1',
            [staffId, adminId]
        );
        if (payrolls.length > 0) {
            if (payrolls[0].payment_status === 'paid') return 0;
            const [result] = await pool.query(
                "UPDATE payroll SET payment_status='paid', paid_date=?, paid_time=? WHERE id=? AND admin_id=?",
                [date, time, payrolls[0].id, adminId]
            );
            return result.affectedRows;
        } else {
            const [result] = await pool.query(
                "INSERT INTO payroll (admin_id, staff_id, payroll_month, payroll_year, payment_status, paid_date, paid_time) VALUES (?, ?, 'Jan', ?, 'paid', ?, ?)",
                [adminId, staffId, currentYear, date, time]
            );
            return result.affectedRows;
        }
    }

    static async payBulkSalary(staffIds, adminId) {
        if (!staffIds || staffIds.length === 0) return 0;
        const date = new Date().toISOString().split('T')[0];
        const time = new Date().toTimeString().split(' ')[0];
        const placeholders = staffIds.map(() => '?').join(',');

        const [payrolls] = await pool.query(
            `SELECT MAX(id) as pid FROM payroll WHERE admin_id = ? AND staff_id IN (${placeholders}) AND (payment_status != 'paid' OR payment_status IS NULL) GROUP BY staff_id`,
            [adminId, ...staffIds]
        );
        const pids = payrolls.map(p => p.pid).filter(id => id);
        if (pids.length === 0) return 0;

        const pidPlaceholders = pids.map(() => '?').join(',');
        const [result] = await pool.query(
            `UPDATE payroll SET payment_status='paid', paid_date=?, paid_time=? WHERE admin_id = ? AND id IN (${pidPlaceholders})`,
            [date, time, adminId, ...pids]
        );
        return result.affectedRows;
    }

    static async getDashboardStats(adminId) {
        const [staffCount] = await pool.query('SELECT COUNT(*) as total FROM staff WHERE admin_id = ?', [adminId]);
        const [salaryPayout] = await pool.query('SELECT SUM(final_salary) as totalPayout FROM payroll WHERE admin_id = ?', [adminId]);
        const [departmentCount] = await pool.query('SELECT COUNT(DISTINCT department) as totalDeps FROM staff WHERE admin_id = ?', [adminId]);
        const [pendingPayroll] = await pool.query('SELECT COUNT(*) as count FROM payroll WHERE admin_id = ? AND (payment_status="pending" OR payment_status IS NULL)', [adminId]);
        const [paidPayroll] = await pool.query('SELECT COUNT(*) as count FROM payroll WHERE admin_id = ? AND payment_status="paid"', [adminId]);

        const [attendanceStats] = await pool.query(
            'SELECT SUM(working_days) as total_working, SUM(cl_used + medical_used + personal_leave) as total_leaves FROM payroll WHERE admin_id = ?',
            [adminId]
        );
        let attendanceRate = 0;
        if (staffCount[0].total > 0) {
            attendanceRate = 100;
            if (attendanceStats[0] && attendanceStats[0].total_working > 0) {
                const tw = attendanceStats[0].total_working;
                const tl = attendanceStats[0].total_leaves || 0;
                attendanceRate = Math.round(((tw - tl) / tw) * 100);
            }
        }

        const [sectionData] = await pool.query(`
            SELECT 
                COALESCE(NULLIF(TRIM(s.section), ''), NULLIF(TRIM(s.department), ''), 'Not Specified') as section_name,
                SUM(p.final_salary) as total_salary,
                COUNT(DISTINCT s.id) as staff_count
            FROM staff s
            LEFT JOIN payroll p ON s.id = p.staff_id AND p.admin_id = ?
            WHERE s.admin_id = ?
            GROUP BY section_name
            ORDER BY total_salary DESC
        `, [adminId, adminId]);

        const [salaryBreakdown] = await pool.query(`
            SELECT 
                COALESCE(ROUND(SUM(basic), 2), 0) as totalBasic,
                COALESCE(ROUND(SUM(hra), 2), 0) as totalHRA,
                COALESCE(ROUND(SUM(da), 2), 0) as totalDA,
                COALESCE(ROUND(SUM(allowance), 2), 0) as totalAllowance,
                COALESCE(ROUND(SUM(pf), 2), 0) as totalPF,
                COALESCE(ROUND(SUM(tax), 2), 0) as totalTax,
                COALESCE(ROUND(SUM(deduction), 2), 0) as totalDeduction,
                COALESCE(ROUND(SUM(gross_salary), 2), 0) as totalGross
            FROM payroll
            WHERE admin_id = ?
        `, [adminId]);

        const [recentlyAdded] = await pool.query(`
            SELECT p.id, s.name, s.role, s.department, s.section, p.final_salary, p.created_at 
            FROM payroll p
            JOIN staff s ON p.staff_id = s.id
            WHERE p.admin_id = ?
            ORDER BY s.name ASC LIMIT 5
        `, [adminId]);

        const [recentlyPaid] = await pool.query(`
            SELECT p.id, s.name, s.department, p.final_salary, p.paid_date, p.paid_time 
            FROM payroll p
            JOIN staff s ON p.staff_id = s.id
            WHERE p.admin_id = ? AND p.payment_status='paid' AND p.paid_date IS NOT NULL 
            ORDER BY p.paid_date DESC, p.paid_time DESC LIMIT 5
        `, [adminId]);

        const [highestSalary] = await pool.query(`
            SELECT s.name, s.department, p.final_salary 
            FROM payroll p
            JOIN staff s ON p.staff_id = s.id
            WHERE p.admin_id = ?
            ORDER BY p.final_salary DESC LIMIT 3
        `, [adminId]);

        const [highestDeduction] = await pool.query(`
            SELECT s.name, s.department, p.deduction, (p.cl_used + p.medical_used + p.personal_leave) as unpaid_leaves 
            FROM payroll p
            JOIN staff s ON p.staff_id = s.id
            WHERE p.admin_id = ? AND p.deduction > 0 ORDER BY p.deduction DESC LIMIT 3
        `, [adminId]);

        const [mostLeaves] = await pool.query(`
            SELECT s.name, s.department, (p.cl_used + p.medical_used + p.personal_leave) as total_leaves
            FROM payroll p
            JOIN staff s ON p.staff_id = s.id
            WHERE p.admin_id = ?
            ORDER BY total_leaves DESC LIMIT 3
        `, [adminId]);

        const today = new Date().toISOString().split('T')[0];
        const [todayAdded] = await pool.query('SELECT COUNT(*) as count FROM payroll WHERE admin_id = ? AND DATE(created_at) = ?', [adminId, today]);
        const [todayPaid] = await pool.query('SELECT COUNT(*) as count FROM payroll WHERE admin_id = ? AND paid_date = ?', [adminId, today]);

        const [monthlyTrend] = await pool.query(`
            SELECT 
                payroll_month as month,
                ROUND(SUM(final_salary), 2) as totalPayout
            FROM payroll
            WHERE admin_id = ? AND payroll_month IS NOT NULL AND TRIM(payroll_month) != ''
            GROUP BY payroll_month
        `, [adminId]);

        return {
            totalStaff: staffCount[0].total || 0,
            totalPayout: salaryPayout[0].totalPayout || 0,
            totalDepartments: departmentCount[0].totalDeps || 0,
            pendingPayroll: pendingPayroll[0].count || 0,
            paidPayroll: paidPayroll[0].count || 0,
            attendanceRate: attendanceRate,
            sectionDistribution: sectionData || [],
            salaryBreakdown: salaryBreakdown[0] || {},
            monthlyTrend: monthlyTrend || [],
            recentlyAdded: recentlyAdded || [],
            recentlyPaid: recentlyPaid || [],
            highestSalary: highestSalary || [],
            highestDeduction: highestDeduction || [],
            mostLeaves: mostLeaves || [],
            todayAdded: todayAdded[0].count || 0,
            todayPaid: todayPaid[0].count || 0
        };
    }
}

module.exports = StaffModel;
