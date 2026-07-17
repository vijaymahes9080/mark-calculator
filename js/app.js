/**
 * Simple Mark Calculator - GPA, CGPA & Percentage
 */
document.addEventListener('DOMContentLoaded', () => {
    const app = new MarkCalculator();
});

class MarkCalculator {
    constructor() {
        this.marksBody = document.getElementById('marks-body');
        this.btnCalculate = document.getElementById('btn-calculate');
        this.btnAddRow = document.getElementById('btn-add-row');
        this.btnReset = document.getElementById('btn-reset');
        this.btnAddSem = document.getElementById('btn-add-sem');

        this.btnAddRow.addEventListener('click', () => this.addRow());
        this.btnReset.addEventListener('click', () => this.resetAll());
        this.btnCalculate.addEventListener('click', () => this.calculate());
        this.btnAddSem.addEventListener('click', () => this.addPreviousSemester());

        // Load saved data
        this.loadData();

        // Add initial rows if empty
        if (this.marksBody.children.length === 0) {
            for (let i = 0; i < 4; i++) {
                this.addRow();
            }
        }
    }

    // Escape HTML to prevent XSS
    escapeAttr(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    addRow(data = null) {
        const tr = document.createElement('tr');

        const code = data?.code || '';
        const name = data?.name || '';
        const credits = data?.credits || '4';
        const maxInternal = data?.maxInternal || '40';
        const maxExternal = data?.maxExternal || '60';
        const internal = data?.internal || '';
        const external = data?.external || '';

        tr.innerHTML = `
            <td><input type="text" class="cell-code" value="${this.escapeAttr(code)}" placeholder="CS3301"></td>
            <td><input type="text" class="cell-name" value="${this.escapeAttr(name)}" placeholder="Data Structures"></td>
            <td><input type="number" class="cell-credits" value="${this.escapeAttr(credits)}" min="1" max="10"></td>
            <td><input type="number" class="cell-max-int" value="${this.escapeAttr(maxInternal)}" min="1"></td>
            <td><input type="number" class="cell-max-ext" value="${this.escapeAttr(maxExternal)}" min="1"></td>
            <td class="cell-total">0</td>
            <td class="cell-grade">-</td>
            <td class="cell-gp">-</td>
            <td>-</td>
            <td><button class="btn btn-danger btn-sm" onclick="this.closest('tr').remove()">X</button></td>
        `;

        this.marksBody.appendChild(tr);
        this.bindRowEvents(tr);
    }

    bindRowEvents(tr) {
        const inputs = tr.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', () => this.updateRow(tr));
        });
        this.updateRow(tr);
    }

    updateRow(tr) {
        const internal = Number(tr.querySelector('.cell-max-int')?.value) || 40;
        const external = Number(tr.querySelector('.cell-max-ext')?.value) || 60;
        const intMark = Number(tr.querySelector('input[placeholder=""]')?.value) || 0;

        // Find internal and external mark inputs
        const allInputs = tr.querySelectorAll('input[type="number"]');
        const intInput = allInputs[2]; // internal marks
        const extInput = allInputs[3]; // external marks

        const intVal = intInput ? Number(intInput.value) || 0 : 0;
        const extVal = extInput ? Number(extInput.value) || 0 : 0;
        const total = intVal + extVal;

        tr.querySelector('.cell-total').textContent = total;

        // Calculate grade if both marks are entered
        if (intInput?.value && extInput?.value) {
            const maxTotal = internal + external;
            const percentage = maxTotal > 0 ? (total / maxTotal) * 100 : 0;

            const rules = this.getActiveRules();
            const result = this.calculateGrade(percentage, intVal, extVal, rules);

            tr.querySelector('.cell-grade').textContent = result.grade;
            tr.querySelector('.cell-gp').textContent = result.point;
            tr.cells[8].innerHTML = result.status === 'PASS'
                ? '<span class="badge badge-pass">PASS</span>'
                : '<span class="badge badge-fail">FAIL</span>';
        } else {
            tr.querySelector('.cell-grade').textContent = '-';
            tr.querySelector('.cell-gp').textContent = '-';
            tr.cells[8].textContent = '-';
        }
    }

    getActiveRules() {
        // Default Anna University R2021 rules
        return {
            passingMarks: { minInternal: 0, minExternal: 45, minTotal: 50 },
            weightage: { internal: 40, external: 60 },
            grades: [
                { grade: 'O', min: 90, max: 100, point: 10, desc: 'Outstanding' },
                { grade: 'A+', min: 80, max: 89, point: 9, desc: 'Excellent' },
                { grade: 'A', min: 70, max: 79, point: 8, desc: 'Very Good' },
                { grade: 'B+', min: 60, max: 69, point: 7, desc: 'Good' },
                { grade: 'B', min: 50, max: 59, point: 6, desc: 'Average' },
                { grade: 'C', min: 45, max: 49, point: 5, desc: 'Satisfactory' },
                { grade: 'F', min: 0, max: 44, point: 0, desc: 'Fail' }
            ]
        };
    }

    calculateGrade(percentage, internal, external, rules) {
        const passMarks = rules.passingMarks;

        // Check pass/fail
        if (external < passMarks.minExternal || percentage < passMarks.minTotal) {
            const failGrade = rules.grades.find(g => g.point === 0) || { grade: 'F', point: 0 };
            return { grade: failGrade.grade, point: 0, status: 'FAIL' };
        }

        // Match grade
        for (const g of rules.grades) {
            if (g.point > 0 && percentage >= g.min && percentage <= g.max) {
                return { grade: g.grade, point: g.point, status: 'PASS' };
            }
        }

        return { grade: 'F', point: 0, status: 'FAIL' };
    }

    calculate() {
        let totalCredits = 0;
        let weightedPoints = 0;
        let earnedCredits = 0;

        const rows = this.marksBody.querySelectorAll('tr');
        rows.forEach(tr => {
            const credits = Number(tr.querySelector('.cell-credits')?.value) || 0;
            const gp = Number(tr.querySelector('.cell-gp')?.textContent) || 0;
            const status = tr.cells[8]?.textContent?.trim();

            totalCredits += credits;
            if (status === 'PASS') {
                earnedCredits += credits;
                weightedPoints += credits * gp;
            }
        });

        // Current semester GPA
        const gpa = totalCredits > 0 ? (weightedPoints / totalCredits) : 0;

        // Get previous semesters data
        const prevData = this.getPreviousSemesters();

        // Calculate CGPA (all semesters combined)
        let allCredits = totalCredits;
        let allWeighted = weightedPoints;

        prevData.forEach(sem => {
            allCredits += sem.credits;
            allWeighted += sem.gpa * sem.credits;
        });

        const cgpa = allCredits > 0 ? (allWeighted / allCredits) : 0;

        // Calculate percentage (CGPA * 9.5)
        const percentage = cgpa * 9.5;

        // Update results
        document.getElementById('result-gpa').textContent = gpa.toFixed(2);
        document.getElementById('result-cgpa').textContent = cgpa.toFixed(2);
        document.getElementById('result-percentage').textContent = percentage.toFixed(2) + '%';
        document.getElementById('result-credits').textContent = `${earnedCredits} / ${allCredits}`;

        // Save data
        this.saveData();
    }

    getPreviousSemesters() {
        const semesters = [];
        const prevDiv = document.getElementById('prev-semesters');
        const semCards = prevDiv.querySelectorAll('.prev-sem');

        semCards.forEach(card => {
            const gpa = Number(card.querySelector('.prev-gpa')?.value) || 0;
            const credits = Number(card.querySelector('.prev-credits')?.value) || 0;
            if (gpa > 0 && credits > 0) {
                semesters.push({ gpa, credits });
            }
        });

        return semesters;
    }

    addPreviousSemester(data = null) {
        const prevDiv = document.getElementById('prev-semesters');
        const div = document.createElement('div');
        div.className = 'prev-sem';

        div.innerHTML = `
            <div class="form-group">
                <label>Semester GPA</label>
                <input type="number" class="prev-gpa" step="0.01" min="0" max="10" value="${data?.gpa || ''}" placeholder="8.5">
            </div>
            <div class="form-group">
                <label>Total Credits</label>
                <input type="number" class="prev-credits" min="1" value="${data?.credits || ''}" placeholder="20">
            </div>
            <button class="btn btn-danger btn-sm" onclick="this.closest('.prev-sem').remove()">Remove</button>
        `;

        prevDiv.appendChild(div);
    }

    resetAll() {
        if (confirm('Reset all marks and data?')) {
            this.marksBody.innerHTML = '';
            document.getElementById('prev-semesters').innerHTML = '';
            document.getElementById('result-gpa').textContent = '0.00';
            document.getElementById('result-cgpa').textContent = '0.00';
            document.getElementById('result-percentage').textContent = '0.00%';
            document.getElementById('result-credits').textContent = '0 / 0';
            document.getElementById('student-name').value = '';
            document.getElementById('student-roll').value = '';
            document.getElementById('student-semester').value = '1';

            for (let i = 0; i < 4; i++) {
                this.addRow();
            }

            localStorage.removeItem('markCalculator');
        }
    }

    saveData() {
        const subjects = [];
        const rows = this.marksBody.querySelectorAll('tr');

        rows.forEach(tr => {
            subjects.push({
                code: tr.querySelector('.cell-code')?.value || '',
                name: tr.querySelector('.cell-name')?.value || '',
                credits: tr.querySelector('.cell-credits')?.value || '4',
                maxInternal: tr.querySelector('.cell-max-int')?.value || '40',
                maxExternal: tr.querySelector('.cell-max-ext')?.value || '60',
                internal: tr.querySelectorAll('input[type="number"]')[2]?.value || '',
                external: tr.querySelectorAll('input[type="number"]')[3]?.value || ''
            });
        });

        const prevSemesters = [];
        const semCards = document.getElementById('prev-semesters').querySelectorAll('.prev-sem');
        semCards.forEach(card => {
            prevSemesters.push({
                gpa: card.querySelector('.prev-gpa')?.value || '',
                credits: card.querySelector('.prev-credits')?.value || ''
            });
        });

        const data = {
            student: {
                name: document.getElementById('student-name').value,
                roll: document.getElementById('student-roll').value,
                semester: document.getElementById('student-semester').value
            },
            subjects,
            prevSemesters
        };

        localStorage.setItem('markCalculator', JSON.stringify(data));
    }

    loadData() {
        try {
            const saved = JSON.parse(localStorage.getItem('markCalculator'));
            if (!saved) return;

            // Restore student info
            if (saved.student) {
                document.getElementById('student-name').value = saved.student.name || '';
                document.getElementById('student-roll').value = saved.student.roll || '';
                document.getElementById('student-semester').value = saved.student.semester || '1';
            }

            // Restore subjects
            if (saved.subjects && saved.subjects.length > 0) {
                saved.subjects.forEach(sub => this.addRow(sub));
            }

            // Restore previous semesters
            if (saved.prevSemesters) {
                saved.prevSemesters.forEach(sem => this.addPreviousSemester(sem));
            }
        } catch (e) {
            console.error('Error loading saved data:', e);
        }
    }
}
