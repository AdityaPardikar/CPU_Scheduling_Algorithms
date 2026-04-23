const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEEAD', 
    '#D4A5A5', '#9B59B6', '#3498DB', '#E67E22', '#1ABC9C'
];

function getColor(id) {
    if (id === 'IDLE') return '#555555';
    const num = parseInt(id.replace('P', ''));
    return colors[(num - 1) % colors.length];
}

function parseInput() {
    const lines = document.getElementById('processInput').value.trim().split('\n');
    let processes = [];
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const parts = line.split(/\s+/).map(Number);
        if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) {
            alert(`Invalid input at line ${i+1}: "${line}". Please enter at least Arrival Time and Burst Time.`);
            return null;
        }
        
        processes.push({
            id: `P${i+1}`,
            at: parts[0],
            bt: parts[1],
            pr: parts[2] !== undefined ? parts[2] : 0,
            rt: parts[1],
            ct: 0,
            tat: 0,
            wt: 0
        });
    }
    
    if (processes.length === 0) {
        alert("Please enter at least one process.");
        return null;
    }
    return processes;
}

function solveFCFS(processes) {
    let p = [...processes].sort((a,b) => a.at - b.at);
    let time = 0;
    let schedule = [];
    let logs = [];
    
    p.forEach(proc => {
        if (time < proc.at) {
            logs.push({ time, msg: `CPU is IDLE until Time ${proc.at}.` });
            schedule.push({ id: "IDLE", start: time, end: proc.at });
            time = proc.at;
        }
        logs.push({ time, msg: `<b>${proc.id}</b> started execution (BT: ${proc.bt}).` });
        schedule.push({ id: proc.id, start: time, end: time + proc.bt });
        time += proc.bt;
        proc.ct = time;
        proc.tat = proc.ct - proc.at;
        proc.wt = proc.tat - proc.bt;
        logs.push({ time, msg: `<b>${proc.id}</b> completed.<br><small>CT = ${proc.ct} <br>TAT = CT - AT = ${proc.ct} - ${proc.at} = ${proc.tat} <br>WT = TAT - BT = ${proc.tat} - ${proc.bt} = ${proc.wt}</small>` });
    });
    
    return { schedule, processes: p, logs };
}

function solveSJF(processes) {
    let p = [...processes];
    let completed = 0;
    let time = 0;
    let schedule = [];
    let logs = [];
    
    while (completed < p.length) {
        let available = p.filter(x => x.at <= time && x.ct === 0);
        
        if (available.length === 0) {
            let nextArrival = Math.min(...p.filter(x => x.ct === 0).map(x => x.at));
            logs.push({ time, msg: `No process available. CPU is IDLE until Time ${nextArrival}.` });
            schedule.push({ id: "IDLE", start: time, end: nextArrival });
            time = nextArrival;
            continue;
        }
        
        available.sort((a,b) => {
            if (a.bt !== b.bt) return a.bt - b.bt;
            return a.at - b.at;
        });
        
        let proc = available[0];
        let others = available.length > 1 ? ` (Available: ${available.map(x=>x.id).join(', ')})` : '';
        logs.push({ time, msg: `<b>${proc.id}</b> selected due to shortest BT (${proc.bt}).${others}` });
        
        schedule.push({ id: proc.id, start: time, end: time + proc.bt });
        time += proc.bt;
        proc.ct = time;
        proc.tat = proc.ct - proc.at;
        proc.wt = proc.tat - proc.bt;
        completed++;
        logs.push({ time, msg: `<b>${proc.id}</b> completed.<br><small>CT = ${proc.ct} <br>TAT = CT - AT = ${proc.ct} - ${proc.at} = ${proc.tat} <br>WT = TAT - BT = ${proc.tat} - ${proc.bt} = ${proc.wt}</small>` });
    }
    
    return { schedule, processes: p, logs };
}

function solveSRTF(processes) {
    let p = [...processes];
    let time = 0;
    let completed = 0;
    let schedule = [];
    let logs = [];
    let currentProc = null;
    let blockStart = 0;
    
    while (completed < p.length) {
        let available = p.filter(x => x.at <= time && x.rt > 0);
        
        if (available.length === 0) {
            if (currentProc !== null) {
                schedule.push({ id: currentProc.id, start: blockStart, end: time });
                currentProc = null;
            }
            if (schedule.length > 0 && schedule[schedule.length-1].id === "IDLE") {
                schedule[schedule.length-1].end = time + 1;
            } else {
                schedule.push({ id: "IDLE", start: time, end: time + 1 });
                logs.push({ time, msg: `CPU is IDLE.` });
            }
            time++;
            continue;
        }
        
        available.sort((a,b) => {
            if (a.rt !== b.rt) return a.rt - b.rt;
            return a.at - b.at;
        });
        
        let shortest = available[0];
        
        if (currentProc !== shortest) {
            if (currentProc !== null) {
                schedule.push({ id: currentProc.id, start: blockStart, end: time });
                logs.push({ time, msg: `<b>${currentProc.id}</b> preempted. Remaining BT: ${currentProc.rt}.` });
            }
            logs.push({ time, msg: `<b>${shortest.id}</b> starts execution. Remaining BT: ${shortest.rt}.` });
            currentProc = shortest;
            blockStart = time;
        }
        
        shortest.rt--;
        time++;
        
        if (shortest.rt === 0) {
            schedule.push({ id: currentProc.id, start: blockStart, end: time });
            shortest.ct = time;
            shortest.tat = shortest.ct - shortest.at;
            shortest.wt = shortest.tat - shortest.bt;
            completed++;
            logs.push({ time, msg: `<b>${shortest.id}</b> completed.<br><small>CT = ${shortest.ct} <br>TAT = CT - AT = ${shortest.ct} - ${shortest.at} = ${shortest.tat} <br>WT = TAT - BT = ${shortest.tat} - ${shortest.bt} = ${shortest.wt}</small>` });
            currentProc = null;
        }
    }
    
    let mergedSchedule = [];
    for (let s of schedule) {
        if (mergedSchedule.length > 0 && mergedSchedule[mergedSchedule.length-1].id === s.id) {
            mergedSchedule[mergedSchedule.length-1].end = s.end;
        } else {
            mergedSchedule.push(s);
        }
    }
    
    return { schedule: mergedSchedule, processes: p, logs };
}

function solveRR(processes, quantum) {
    let p = [...processes];
    p.sort((a,b) => a.at - b.at);
    
    let time = 0;
    let completed = 0;
    let queue = [];
    let schedule = [];
    let logs = [];
    let pIdx = 0;
    
    function checkArrivals(t) {
        while (pIdx < p.length && p[pIdx].at <= t) {
            queue.push(p[pIdx]);
            logs.push({ time: t, msg: `<b>${p[pIdx].id}</b> arrived and joined the ready queue.` });
            pIdx++;
        }
    }
    
    checkArrivals(time);
    
    while (completed < p.length) {
        if (queue.length === 0) {
            let nextArrival = p[pIdx].at;
            schedule.push({ id: "IDLE", start: time, end: nextArrival });
            logs.push({ time, msg: `Queue empty. CPU is IDLE until Time ${nextArrival}.` });
            time = nextArrival;
            checkArrivals(time);
            continue;
        }
        
        let proc = queue.shift();
        let exec = Math.min(quantum, proc.rt);
        
        logs.push({ time, msg: `<b>${proc.id}</b> dequeued and executing for ${exec}ms (Remaining: ${proc.rt}ms).` });
        schedule.push({ id: proc.id, start: time, end: time + exec });
        
        for (let i = 1; i <= exec; i++) {
            time++;
            checkArrivals(time);
        }
        
        proc.rt -= exec;
        
        if (proc.rt === 0) {
            proc.ct = time;
            proc.tat = proc.ct - proc.at;
            proc.wt = proc.tat - proc.bt;
            completed++;
            logs.push({ time, msg: `<b>${proc.id}</b> completed.<br><small>CT = ${proc.ct} <br>TAT = CT - AT = ${proc.ct} - ${proc.at} = ${proc.tat} <br>WT = TAT - BT = ${proc.tat} - ${proc.bt} = ${proc.wt}</small>` });
        } else {
            queue.push(proc);
            logs.push({ time, msg: `<b>${proc.id}</b> preempted. Re-joined the queue with ${proc.rt}ms remaining.` });
        }
    }
    
    let mergedSchedule = [];
    for (let s of schedule) {
        if (mergedSchedule.length > 0 && mergedSchedule[mergedSchedule.length-1].id === s.id) {
            mergedSchedule[mergedSchedule.length-1].end = s.end;
        } else {
            mergedSchedule.push(s);
        }
    }
    
    return { schedule: mergedSchedule, processes: p, logs };
}

function solvePriority(processes) {
    let p = [...processes];
    let completed = 0;
    let time = 0;
    let schedule = [];
    let logs = [];
    
    while (completed < p.length) {
        let available = p.filter(x => x.at <= time && x.ct === 0);
        
        if (available.length === 0) {
            let nextArrival = Math.min(...p.filter(x => x.ct === 0).map(x => x.at));
            logs.push({ time, msg: `CPU is IDLE until Time ${nextArrival}.` });
            schedule.push({ id: "IDLE", start: time, end: nextArrival });
            time = nextArrival;
            continue;
        }
        
        // Priority scheduling (Lower number = Higher Priority)
        available.sort((a,b) => {
            if (a.pr !== b.pr) return a.pr - b.pr;
            return a.at - b.at;
        });
        
        let proc = available[0];
        logs.push({ time, msg: `<b>${proc.id}</b> selected due to highest priority (${proc.pr}).` });
        schedule.push({ id: proc.id, start: time, end: time + proc.bt });
        time += proc.bt;
        proc.ct = time;
        proc.tat = proc.ct - proc.at;
        proc.wt = proc.tat - proc.bt;
        completed++;
        logs.push({ time, msg: `<b>${proc.id}</b> completed.<br><small>CT = ${proc.ct} <br>TAT = CT - AT = ${proc.ct} - ${proc.at} = ${proc.tat} <br>WT = TAT - BT = ${proc.tat} - ${proc.bt} = ${proc.wt}</small>` });
    }
    
    return { schedule, processes: p, logs };
}

let currentSchedule = [];
let currentProcesses = [];
let currentLogs = [];
let currentTitle = "";
let currentStep = 1;

function runAlgorithm(algo) {
    const processes = parseInput();
    if (!processes) return;
    
    let result;
    let title = "";
    
    if (algo === 'fcfs') {
        result = solveFCFS(processes);
        title = "First Come First Serve (FCFS)";
    } else if (algo === 'sjf') {
        result = solveSJF(processes);
        title = "Shortest Job First (SJF)";
    } else if (algo === 'srtf') {
        result = solveSRTF(processes);
        title = "Shortest Remaining Time First (SRTF)";
    } else if (algo === 'rr') {
        const q = parseInt(document.getElementById('quantum').value);
        if (isNaN(q) || q < 1) {
            alert("Please enter a valid Time Quantum (≥ 1).");
            return;
        }
        result = solveRR(processes, q);
        title = `Round Robin (Quantum = ${q})`;
    } else if (algo === 'priority') {
        result = solvePriority(processes);
        title = "Priority Scheduling (Non-Preemptive)";
    }
    
    currentSchedule = result.schedule;
    currentProcesses = result.processes;
    currentLogs = result.logs;
    currentTitle = title;
    currentStep = 1;
    
    if (currentSchedule.length === 0) {
        document.getElementById('output').innerHTML = `<p>No schedule generated.</p>`;
        return;
    }
    
    renderStep();
}

function nextStep() {
    if (currentStep < currentSchedule.length) {
        currentStep++;
        renderStep();
    }
}

function prevStep() {
    if (currentStep > 1) {
        currentStep--;
        renderStep();
    }
}

function renderStep() {
    const title = currentTitle;
    const schedule = currentSchedule.slice(0, currentStep);
    const processes = currentProcesses;
    const logs = currentLogs;
    const output = document.getElementById('output');
    
    let totalTime = schedule.length > 0 ? schedule[schedule.length - 1].end : 0;
    
    let ganttHTML = schedule.map((block, i) => {
        const width = Math.max(40, (block.end - block.start) * 20); // Scale for width
        const color = getColor(block.id);
        const isIdle = block.id === 'IDLE';
        const delay = i * 0.1; 
        
        return `
            <div class="gantt-block ${isIdle ? 'idle' : ''}" style="flex: ${block.end - block.start}; min-width: ${width}px; background-color: ${isIdle ? 'rgba(255,255,255,0.02)' : color + '22'}; border-bottom: 4px solid ${color}; animation-delay: ${delay}s">
                <span class="pid" style="color: ${isIdle ? 'var(--text-muted)' : color}">${block.id}</span>
                <span class="time-label start">${block.start}</span>
                ${i === schedule.length - 1 ? `<span class="time-label end">${block.end}</span>` : ''}
            </div>
        `;
    }).join('');
    
    let avgTAT = processes.reduce((acc, p) => acc + p.tat, 0) / processes.length;
    let avgWT = processes.reduce((acc, p) => acc + p.wt, 0) / processes.length;
    
    processes.sort((a, b) => parseInt(a.id.substring(1)) - parseInt(b.id.substring(1)));
    
    let tableHTML = `
        <table class="metrics-table">
            <thead>
                <tr>
                    <th>Process</th>
                    <th>AT</th>
                    <th>BT</th>
                    <th>Priority</th>
                    <th>CT</th>
                    <th>TAT</th>
                    <th>WT</th>
                </tr>
            </thead>
            <tbody>
                ${processes.map(p => `
                    <tr>
                        <td><strong style="color: ${getColor(p.id)}">${p.id}</strong></td>
                        <td>${p.at}</td>
                        <td>${p.bt}</td>
                        <td>${p.pr}</td>
                        <td>${p.ct}</td>
                        <td>${p.tat}</td>
                        <td>${p.wt}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    
    let visibleLogs = logs.filter(log => log.time <= totalTime);
    
    let logsHTML = `
        <div class="timeline-container">
            ${visibleLogs.map((log, i) => `
                <div class="timeline-item" style="animation-delay: 0.1s">
                    <div class="timeline-time">Time ${log.time}</div>
                    <div class="timeline-content">${log.msg}</div>
                </div>
            `).join('')}
        </div>
    `;
    
    output.innerHTML = `
        <div class="result-header">
            <h3>${title}</h3>
        </div>
        
        <div class="gantt-wrapper">
            <div class="gantt">
                ${ganttHTML}
            </div>
            <div class="gantt-controls" style="display: flex; justify-content: center; gap: 1rem; margin-top: 1.5rem;">
                <button class="btn" style="flex: 0 1 auto; padding: 0.5rem 1.5rem;" onclick="prevStep()" ${currentStep <= 1 ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>&larr; Previous</button>
                <span style="align-self: center; font-weight: 600; color: var(--text-muted);">Step ${currentStep} of ${currentSchedule.length}</span>
                <button class="btn" style="flex: 0 1 auto; padding: 0.5rem 1.5rem;" onclick="nextStep()" ${currentStep >= currentSchedule.length ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''}>Next &rarr;</button>
            </div>
        </div>
        
        <div class="metrics-grid">
            <div class="table-wrapper glass-panel" style="animation: slideIn 0.5s ease-out backwards; animation-delay: 0.3s; height: fit-content;">
                <h4 class="section-title">Process Metrics</h4>
                ${tableHTML}
                
                <div class="averages">
                    <div class="avg-card">
                        <span>Average TAT</span>
                        <strong>${avgTAT.toFixed(2)} ms</strong>
                    </div>
                    <div class="avg-card">
                        <span>Average WT</span>
                        <strong>${avgWT.toFixed(2)} ms</strong>
                    </div>
                </div>
            </div>
            
            <div class="log-wrapper glass-panel" style="animation: slideIn 0.5s ease-out backwards; animation-delay: 0.4s;">
                <h4 class="section-title">Execution Logs & Calculations</h4>
                ${logsHTML}
            </div>
        </div>
    `;
}