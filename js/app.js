/**
 * Premium Mark Calculator - GPA, CGPA & Percentage
 * Includes: Theme selector, local storage auto-save, SVG performance charts, and CGPA predictor.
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
        this.themeSelector = document.getElementById('theme-selector');

        // Predictor controls
        this.targetCgpaSlider = document.getElementById('target-cgpa');
        this.targetCgpaVal = document.getElementById('target-cgpa-val');
        this.remainingCreditsInput = document.getElementById('remaining-credits');

        // Setup Event Listeners
        this.btnAddRow.addEventListener('click', () => this.addRow());
        this.btnReset.addEventListener('click', () => this.resetAll());
        this.btnCalculate.addEventListener('click', () => this.calculate());
        this.btnAddSem.addEventListener('click', () => this.addPreviousSemester());
        this.themeSelector.addEventListener('change', (e) => this.setTheme(e.target.value));

        if (this.targetCgpaSlider) {
            this.targetCgpaSlider.addEventListener('input', (e) => {
                this.targetCgpaVal.textContent = parseFloat(e.target.value).toFixed(1);
                this.calculatePredictor();
            });
        }
        if (this.remainingCreditsInput) {
            this.remainingCreditsInput.addEventListener('input', () => this.calculatePredictor());
        }

        // Initialize state
        this.loadTheme();
        this.loadData();

        // If no rows, load default rows
        if (this.marksBody.children.length === 0) {
            const defaultSubjects = [
                { code: 'CS3301', name: 'Data Structures', credits: '4', maxInternal: '40', maxExternal: '60', internal: '34', external: '48' },
                { code: 'CS3302', name: 'Operating Systems', credits: '4', maxInternal: '40', maxExternal: '60', internal: '36', external: '51' },
                { code: 'CS3303', name: 'Computer Networks', credits: '3', maxInternal: '40', maxExternal: '60', internal: '32', external: '45' },
                { code: 'MA3151', name: 'Linear Algebra', credits: '4', maxInternal: '40', maxExternal: '60', internal: '30', external: '42' }
            ];
            defaultSubjects.forEach(sub => this.addRow(sub));
        }

        // Run initial calculations
        this.calculate();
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

    // Set layout theme
    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('calculator-theme', theme);
        this.themeSelector.value = theme;
        
        // Re-render charts to adjust text/stroke colors based on theme if needed
        this.renderCharts();
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('calculator-theme') || 'dark';
        this.setTheme(savedTheme);
    }

    addRow(data = null) {
        const tr = document.createElement('tr');

        const code = data?.code || '';
        const name = data?.name || '';
        const credits = data?.credits || '4';
        const maxInternal = data?.maxInternal || '40';
        const maxExternal = data?.maxExternal || '60';
        const internal = data?.internal !== undefined ? data.internal : '';
        const external = data?.external !== undefined ? data.external : '';

        tr.innerHTML = `
            <td><input type="text" class="cell-code" value="${this.escapeAttr(code)}" placeholder="CS3301"></td>
            <td><input type="text" class="cell-name" value="${this.escapeAttr(name)}" placeholder="Data Structures"></td>
            <td><input type="number" class="cell-credits" value="${this.escapeAttr(credits)}" min="1" max="10"></td>
            <td><input type="number" class="cell-max-int" value="${this.escapeAttr(maxInternal)}" min="1" placeholder="40"></td>
            <td><input type="number" class="cell-max-ext" value="${this.escapeAttr(maxExternal)}" min="1" placeholder="60"></td>
            <td><input type="number" class="cell-int" value="${this.escapeAttr(internal)}" min="0" placeholder="0"></td>
            <td><input type="number" class="cell-ext" value="${this.escapeAttr(external)}" min="0" placeholder="0"></td>
            <td class="cell-total">0</td>
            <td class="cell-grade">-</td>
            <td class="cell-gp">-</td>
            <td>-</td>
            <td><button class="btn btn-danger btn-sm btn-delete-row">X</button></td>
        `;

        this.marksBody.appendChild(tr);

        // Bind delete event
        tr.querySelector('.btn-delete-row').addEventListener('click', () => {
            tr.remove();
            this.calculate();
        });

        this.bindRowEvents(tr);
    }

    bindRowEvents(tr) {
        const inputs = tr.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', () => {
                this.updateRow(tr);
                this.calculate();
            });
        });
        this.updateRow(tr);
    }

    updateRow(tr) {
        const internalMax = Number(tr.querySelector('.cell-max-int')?.value) || 40;
        const externalMax = Number(tr.querySelector('.cell-max-ext')?.value) || 60;
        const intValInput = tr.querySelector('.cell-int');
        const extValInput = tr.querySelector('.cell-ext');

        const intVal = intValInput?.value !== '' ? Number(intValInput.value) : null;
        const extVal = extValInput?.value !== '' ? Number(extValInput.value) : null;

        if (intVal !== null && extVal !== null) {
            const total = intVal + extVal;
            tr.querySelector('.cell-total').textContent = total;

            const maxTotal = internalMax + externalMax;
            const percentage = maxTotal > 0 ? (total / maxTotal) * 100 : 0;

            const rules = this.getActiveRules();
            const result = this.calculateGrade(percentage, intVal, extVal, internalMax, externalMax, rules);

            tr.querySelector('.cell-grade').textContent = result.grade;
            tr.querySelector('.cell-gp').textContent = result.point;

            tr.cells[10].innerHTML = result.status === 'PASS'
                ? '<span class="badge badge-pass">PASS</span>'
                : '<span class="badge badge-fail">FAIL</span>';
        } else {
            tr.querySelector('.cell-total').textContent = '0';
            tr.querySelector('.cell-grade').textContent = '-';
            tr.querySelector('.cell-gp').textContent = '-';
            tr.cells[10].innerHTML = '-';
        }
    }

    getActiveRules() {
        return {
            passingMarks: { minExternalPercent: 45, minTotalPercent: 50 },
            grades: [
                { grade: 'O', min: 90, max: 100, point: 10, color: '#10b981' },
                { grade: 'A+', min: 80, max: 89, point: 9, color: '#3b82f6' },
                { grade: 'A', min: 70, max: 79, point: 8, color: '#6366f1' },
                { grade: 'B+', min: 60, max: 69, point: 7, color: '#a855f7' },
                { grade: 'B', min: 50, max: 59, point: 6, color: '#eab308' },
                { grade: 'C', min: 45, max: 49, point: 5, color: '#f97316' },
                { grade: 'F', min: 0, max: 44, point: 0, color: '#ef4444' }
            ]
        };
    }

    calculateGrade(percentage, internal, external, maxInternal, maxExternal, rules) {
        const passRule = rules.passingMarks;
        const extObtainedPercent = maxExternal > 0 ? (external / maxExternal) * 100 : 0;

        // Check fail conditions (e.g. external marks must be at least 45% of maximum external marks, and total percentage must be >= 50%)
        if (extObtainedPercent < passRule.minExternalPercent || percentage < passRule.minTotalPercent) {
            return { grade: 'F', point: 0, status: 'FAIL' };
        }

        // Match grade based on percentage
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
            const gpText = tr.querySelector('.cell-gp')?.textContent;
            const gp = gpText && gpText !== '-' ? Number(gpText) : null;
            const status = tr.cells[10]?.querySelector('.badge')?.textContent?.trim();

            if (gp !== null) {
                totalCredits += credits;
                if (status === 'PASS') {
                    earnedCredits += credits;
                    weightedPoints += credits * gp;
                }
            }
        });

        // Current semester GPA
        const gpa = totalCredits > 0 ? (weightedPoints / totalCredits) : 0;

        // Get previous semesters data
        const prevData = this.getPreviousSemesters();

        // Calculate CGPA
        let allCredits = totalCredits;
        let allWeighted = weightedPoints;

        prevData.forEach(sem => {
            allCredits += sem.credits;
            allWeighted += sem.gpa * sem.credits;
        });

        const cgpa = allCredits > 0 ? (allWeighted / allCredits) : 0;

        // Calculate percentage (CGPA * 9.5)
        const percentage = cgpa * 9.5;

        // Update UI
        document.getElementById('result-gpa').textContent = gpa.toFixed(2);
        document.getElementById('result-cgpa').textContent = cgpa.toFixed(2);
        document.getElementById('result-percentage').textContent = percentage.toFixed(2) + '%';
        document.getElementById('result-credits').textContent = `${earnedCredits} / ${allCredits}`;

        // Save progress to local storage
        this.saveData();

        // Re-render performance charts
        this.renderCharts();

        // Update target predictor calculation
        this.calculatePredictor();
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
                <label>GPA</label>
                <input type="number" class="prev-gpa" step="0.01" min="0" max="10" value="${data?.gpa || ''}" placeholder="8.50">
            </div>
            <div class="form-group">
                <label>Credits</label>
                <input type="number" class="prev-credits" min="1" value="${data?.credits || ''}" placeholder="22">
            </div>
            <button class="btn btn-danger btn-sm btn-remove-sem" style="margin-top: 20px;">X</button>
        `;

        prevDiv.appendChild(div);

        // Bind remove and input events
        div.querySelector('.btn-remove-sem').addEventListener('click', () => {
            div.remove();
            this.calculate();
        });

        div.querySelectorAll('input').forEach(input => {
            input.addEventListener('input', () => this.calculate());
        });

        this.calculate();
    }

    calculatePredictor() {
        const currentCgpa = parseFloat(document.getElementById('result-cgpa').textContent) || 0;
        
        // Sum total credits currently earned/calculated
        let currentCredits = 0;
        const rows = this.marksBody.querySelectorAll('tr');
        rows.forEach(tr => {
            const credits = Number(tr.querySelector('.cell-credits')?.value) || 0;
            const gpText = tr.querySelector('.cell-gp')?.textContent;
            if (gpText && gpText !== '-') {
                currentCredits += credits;
            }
        });
        const prevData = this.getPreviousSemesters();
        prevData.forEach(sem => {
            currentCredits += sem.credits;
        });

        const targetCgpa = parseFloat(this.targetCgpaSlider?.value) || 8.5;
        const remainingCredits = parseInt(this.remainingCreditsInput?.value) || 0;

        const reqGpaValEl = document.getElementById('required-gpa-val');
        const reqFeedbackEl = document.getElementById('predictor-feedback-text');

        if (currentCredits === 0) {
            reqGpaValEl.textContent = '-';
            reqFeedbackEl.textContent = 'Enter marks/credits first to set a baseline.';
            return;
        }

        if (remainingCredits <= 0) {
            reqGpaValEl.textContent = '-';
            reqFeedbackEl.textContent = 'Please enter valid future credits.';
            return;
        }

        const totalCredits = currentCredits + remainingCredits;
        const totalNeededPoints = targetCgpa * totalCredits;
        const currentPoints = currentCgpa * currentCredits;
        const remainingPointsNeeded = totalNeededPoints - currentPoints;
        const requiredGpa = remainingPointsNeeded / remainingCredits;

        if (requiredGpa > 10.0) {
            reqGpaValEl.textContent = requiredGpa.toFixed(2);
            reqGpaValEl.style.color = 'var(--danger)';
            reqFeedbackEl.textContent = `❌ Impossible (Max GPA is 10.00). Lower target CGPA or increase semesters.`;
        } else if (requiredGpa <= 5.0 && requiredGpa > 0) {
            reqGpaValEl.textContent = requiredGpa.toFixed(2);
            reqGpaValEl.style.color = 'var(--accent)';
            reqFeedbackEl.textContent = `✅ Very Achievable! Keep up a steady performance.`;
        } else if (requiredGpa <= 0) {
            reqGpaValEl.textContent = '0.00';
            reqGpaValEl.style.color = 'var(--accent)';
            reqFeedbackEl.textContent = `🎉 Completed! You have already surpassed this target CGPA.`;
        } else {
            reqGpaValEl.textContent = requiredGpa.toFixed(2);
            reqGpaValEl.style.color = 'var(--primary)';
            reqFeedbackEl.textContent = `🎯 Focus required: Maintain an average GPA of ${requiredGpa.toFixed(2)} in remaining subjects.`;
        }
    }

    renderCharts() {
        const gradeChartContainer = document.getElementById('grade-chart-container');
        const subjectChartContainer = document.getElementById('subject-chart-container');

        if (!gradeChartContainer || !subjectChartContainer) return;

        // Extract active data
        const gradesList = [];
        const subjectsData = [];
        
        const rows = this.marksBody.querySelectorAll('tr');
        rows.forEach(tr => {
            const code = tr.querySelector('.cell-code')?.value || 'SUB';
            const grade = tr.querySelector('.cell-grade')?.textContent || '-';
            const gpText = tr.querySelector('.cell-gp')?.textContent;
            const gp = gpText && gpText !== '-' ? Number(gpText) : null;

            if (gp !== null && grade !== '-') {
                gradesList.push(grade);
                subjectsData.push({ code, gp });
            }
        });

        // 1. Render Grade Distribution Donut Chart (SVG)
        if (gradesList.length === 0) {
            gradeChartContainer.innerHTML = '<span class="hint">No grade data to display</span>';
        } else {
            // Count grades
            const gradeCounts = {};
            gradesList.forEach(g => {
                gradeCounts[g] = (gradeCounts[g] || 0) + 1;
            });

            const totalGrades = gradesList.length;
            const rules = this.getActiveRules();
            const uniqueGrades = rules.grades.filter(g => gradeCounts[g.grade] > 0);

            // Compute SVG pie sectors
            let accumulatedPercentage = 0;
            let pathsSvg = '';
            
            // Draw using strokes on circle
            // Radius = 50, Circumference = 2 * PI * R = 314.16
            const radius = 50;
            const cx = 80;
            const cy = 80;
            const circ = 2 * Math.PI * radius;

            uniqueGrades.forEach((g, index) => {
                const count = gradeCounts[g.grade];
                const pct = count / totalGrades;
                const dashArray = `${pct * circ} ${circ}`;
                const dashOffset = -accumulatedPercentage * circ;

                pathsSvg += `
                    <circle cx="${cx}" cy="${cy}" r="${radius}" 
                            fill="transparent" 
                            stroke="${g.color}" 
                            stroke-width="18" 
                            stroke-dasharray="${dashArray}" 
                            stroke-dashoffset="${dashOffset}" 
                            transform="rotate(-90 ${cx} ${cy})">
                        <title>${g.grade}: ${count} subject(s) (${Math.round(pct * 100)}%)</title>
                    </circle>
                `;
                accumulatedPercentage += pct;
            });

            // Create legend
            let legendSvg = '';
            uniqueGrades.forEach((g, index) => {
                const count = gradeCounts[g.grade];
                const yPos = 30 + (index * 18);
                legendSvg += `
                    <g transform="translate(160, ${yPos})">
                        <rect width="12" height="12" rx="3" fill="${g.color}"/>
                        <text x="20" y="10" fill="var(--text)" font-size="11" font-weight="500">${g.grade} (${count})</text>
                    </g>
                `;
            });

            gradeChartContainer.innerHTML = `
                <svg width="100%" height="160" viewBox="0 0 280 160">
                    <!-- Donut background -->
                    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="transparent" stroke="var(--border)" stroke-width="18"/>
                    <!-- Donut slices -->
                    ${pathsSvg}
                    <!-- Center Hole -->
                    <circle cx="${cx}" cy="${cy}" r="38" fill="var(--card-bg)" />
                    <!-- Center Text -->
                    <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="var(--text)" font-size="14" font-weight="800">${totalGrades}</text>
                    <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="var(--text-secondary)" font-size="8" font-weight="600" letter-spacing="0.5">SUBJS</text>
                    <!-- Legend -->
                    ${legendSvg}
                </svg>
            `;
        }

        // 2. Render Subject GP Bar Chart (SVG)
        if (subjectsData.length === 0) {
            subjectChartContainer.innerHTML = '<span class="hint">No performance data to display</span>';
        } else {
            const chartWidth = 260;
            const chartHeight = 130;
            const paddingLeft = 30;
            const paddingBottom = 20;
            const drawWidth = chartWidth - paddingLeft;
            const drawHeight = chartHeight - paddingBottom;

            const barWidth = Math.max(12, Math.floor((drawWidth / subjectsData.length) * 0.55));
            const barSpacing = Math.floor((drawWidth / subjectsData.length) * 0.45);

            let barsSvg = '';
            let gridSvg = '';

            // Draw Y-axis gridlines (for Grade Points 2, 4, 6, 8, 10)
            const maxGP = 10;
            for (let i = 2; i <= maxGP; i += 2) {
                const y = drawHeight - (i / maxGP) * drawHeight;
                gridSvg += `
                    <line x1="${paddingLeft}" y1="${y}" x2="${chartWidth}" y2="${y}" stroke="var(--border)" stroke-width="1" stroke-dasharray="2, 4"/>
                    <text x="${paddingLeft - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-secondary)" font-size="8" font-weight="600">${i}</text>
                `;
            }

            // Draw Bars
            subjectsData.forEach((sub, index) => {
                const gpValue = sub.gp;
                const h = (gpValue / maxGP) * drawHeight;
                const x = paddingLeft + (index * (barWidth + barSpacing)) + (barSpacing / 2);
                const y = drawHeight - h;

                // Color based on performance
                let color = 'var(--primary)';
                if (gpValue >= 9) color = 'var(--accent)'; // Great performance
                else if (gpValue < 5) color = 'var(--danger)'; // Fail/Low performance

                barsSvg += `
                    <rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="4" fill="${color}" opacity="0.85">
                        <title>${sub.code}: GP ${gpValue}</title>
                    </rect>
                    <!-- Subject Code Label -->
                    <text x="${x + (barWidth / 2)}" y="${drawHeight + 14}" text-anchor="middle" fill="var(--text-secondary)" font-size="8" font-weight="600" transform="rotate(0)">
                        ${sub.code.substring(0, 5)}
                    </text>
                `;
            });

            subjectChartContainer.innerHTML = `
                <svg width="100%" height="160" viewBox="0 0 ${chartWidth} ${chartHeight + 10}">
                    <!-- Grid Lines -->
                    ${gridSvg}
                    <!-- X-Axis Line -->
                    <line x1="${paddingLeft}" y1="${drawHeight}" x2="${chartWidth}" y2="${drawHeight}" stroke="var(--border)" stroke-width="1.5"/>
                    <!-- Bars -->
                    ${barsSvg}
                </svg>
            `;
        }
    }

    resetAll() {
        if (confirm('Are you sure you want to reset your workspace? This will clear all inputs and saved grades.')) {
            this.marksBody.innerHTML = '';
            document.getElementById('prev-semesters').innerHTML = '';
            document.getElementById('result-gpa').textContent = '0.00';
            document.getElementById('result-cgpa').textContent = '0.00';
            document.getElementById('result-percentage').textContent = '0.00%';
            document.getElementById('result-credits').textContent = '0 / 0';
            document.getElementById('student-name').value = '';
            document.getElementById('student-roll').value = '';
            document.getElementById('student-semester').value = '1';

            // Add standard empty rows
            for (let i = 0; i < 4; i++) {
                this.addRow();
            }

            localStorage.removeItem('markCalculator');
            this.calculate();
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
                internal: tr.querySelector('.cell-int')?.value || '',
                external: tr.querySelector('.cell-ext')?.value || ''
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
            prevSemesters,
            targetCgpa: this.targetCgpaSlider?.value || '8.5',
            remainingCredits: this.remainingCreditsInput?.value || '60'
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
                this.marksBody.innerHTML = '';
                saved.subjects.forEach(sub => this.addRow(sub));
            }

            // Restore previous semesters
            if (saved.prevSemesters && saved.prevSemesters.length > 0) {
                document.getElementById('prev-semesters').innerHTML = '';
                saved.prevSemesters.forEach(sem => this.addPreviousSemester(sem));
            }

            // Restore target predictor goal
            if (saved.targetCgpa && this.targetCgpaSlider) {
                this.targetCgpaSlider.value = saved.targetCgpa;
                this.targetCgpaVal.textContent = parseFloat(saved.targetCgpa).toFixed(1);
            }
            if (saved.remainingCredits && this.remainingCreditsInput) {
                this.remainingCreditsInput.value = saved.remainingCredits;
            }
        } catch (e) {
            console.error('Error loading saved calculator data:', e);
        }
    }
}
