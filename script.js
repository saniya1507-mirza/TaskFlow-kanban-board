const form = document.querySelector(".task-form");
const submitButton = form.querySelector('button[type="submit"]');

const columns = {
    todo: document.querySelector('[data-status="todo"]'),
    progress: document.querySelector('[data-status="progress"]'),
    done: document.querySelector('[data-status="done"]')
};

const STORAGE_KEY = "taskflow_tasks";

let tasks = [];
let editingId = null;
let draggedId = null;

const searchTerms = {
    todo: "",
    progress: "",
    done: ""
};

// DASHBOARD AND SEARCH STYLING

const dashboardStyle = document.createElement("style");

dashboardStyle.textContent = `
.task-dashboard {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 18px;
    margin-bottom: 30px;
}

.stat-card {
    background: white;
    padding: 22px;
    border-radius: 12px;
    border: 1px solid #E2E8F0;
}

.stat-card h3 {
    font-size: 14px;
    color: #64748B;
    margin-bottom: 12px;
}

.stat-card .stat-number {
    font-size: 30px;
    font-weight: bold;
    color: #3730A3;
}

.progress-section {
    background: white;
    padding: 22px;
    border: 1px solid #E2E8F0;
    border-radius: 12px;
    margin-bottom: 30px;
}

.progress-heading {
    display: flex;
    justify-content: space-between;
    margin-bottom: 14px;
    font-weight: bold;
}

.progress-track {
    height: 12px;
    background: #E2E8F0;
    border-radius: 20px;
    overflow: hidden;
}

.progress-fill {
    height: 100%;
    width: 0%;
    background: #4F46E5;
    border-radius: 20px;
    transition: width 0.3s ease;
}

.column-search {
    width: 100%;
    padding: 11px 13px;
    margin-bottom: 18px;
    border: 1px solid #CBD5E1;
    border-radius: 7px;
    background: white;
    font-size: 13px;
    outline: none;
}

.column-search:focus {
    border-color: #6366F1;
    box-shadow: 0 0 0 3px #EEF2FF;
}

.no-search-results {
    text-align: center;
    color: #94A3B8;
    font-size: 13px;
    padding: 20px 5px;
}

.import-section {
    margin-bottom: 25px;
}

.import-button {
    background: #3730A3;
    color: white;
    padding: 12px 20px;
    border: none;
    border-radius: 7px;
    font-size: 14px;
    cursor: pointer;
}

.import-button:hover {
    background: #4338CA;
}

@media(max-width: 750px) {
    .task-dashboard {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
    }

    .stat-card {
        padding: 16px;
    }
}
`;

document.head.appendChild(dashboardStyle);

// CREATE DASHBOARD

const dashboard = document.createElement("section");
dashboard.className = "task-dashboard";

dashboard.innerHTML = `
    <div class="stat-card">
        <h3>Total Tasks</h3>
        <div class="stat-number" id="totalTasks">0</div>
    </div>
    <div class="stat-card">
        <h3>To Do</h3>
        <div class="stat-number" id="todoTasks">0</div>
    </div>
    <div class="stat-card">
        <h3>In Progress</h3>
        <div class="stat-number" id="progressTasks">0</div>
    </div>
    <div class="stat-card">
        <h3>Completed</h3>
        <div class="stat-number" id="doneTasks">0</div>
    </div>
`;

const progressSection = document.createElement("section");
progressSection.className = "progress-section";

progressSection.innerHTML = `
    <div class="progress-heading">
        <span>Overall Progress</span>
        <span id="progressPercentage">0%</span>
    </div>
    <div class="progress-track">
        <div class="progress-fill" id="progressFill"></div>
    </div>
`;

const container = document.querySelector(".container");
const taskFormSection = document.querySelector(".task-form-section") ||
    document.querySelector(".add-task-section");

container.insertBefore(dashboard, taskFormSection);
container.insertBefore(progressSection, taskFormSection);

// IMPORT STARTER DATA BUTTON

const importSection = document.createElement("section");
importSection.className = "import-section";

const importButton = document.createElement("button");
importButton.type = "button";
importButton.className = "import-button";
importButton.textContent = "↓ Import Starter Data";

importSection.appendChild(importButton);

container.insertBefore(importSection, document.querySelector(".kanban-board"));

// CREATE INDEPENDENT SEARCH BARS

Object.entries(columns).forEach(([status, column]) => {
    const search = document.createElement("input");

    search.type = "search";
    search.className = "column-search";

    search.placeholder = {
        todo: "Search To Do tasks...",
        progress: "Search In Progress tasks...",
        done: "Search Done tasks..."
    }[status];

    search.addEventListener("input", function() {
        searchTerms[status] = search.value.toLowerCase().trim();
        filterColumn(status);
    });

    column.querySelector(".column-header")
        .insertAdjacentElement("afterend", search);
});

// SEARCH FILTER

function filterColumn(status) {
    const column = columns[status];
    const search = searchTerms[status];

    const cards = column.querySelectorAll(".task-card");
    let visibleCount = 0;

    cards.forEach(card => {
        const content = card.dataset.searchText || "";
        const matches = content.includes(search);

        card.style.display = matches ? "" : "none";

        if (matches) visibleCount++;
    });

    let message = column.querySelector(".no-search-results");

    if (message) message.remove();

    if (search && visibleCount === 0) {
        message = document.createElement("p");
        message.className = "no-search-results";
        message.textContent = "No matching tasks found.";
        column.appendChild(message);
    }
}

// LOAD TASKS

function loadTasks() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        tasks = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(tasks)) tasks = [];

        tasks = tasks.filter(task =>
            task &&
            typeof task.id === "string" &&
            typeof task.title === "string" &&
            columns[task.status]
        );

    } catch (error) {
        tasks = [];
        console.error("Loading error:", error);
    }
}

// SAVE TASKS

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
        alert("Could not save tasks in this browser.");
        console.error(error);
    }
}

// IMPORT STARTER DATA

const starterTasks = [
    {
        title: "Design Homepage",
        description: "Create a clean and responsive homepage design.",
        priority: "High Priority",
        dueDate: "",
        status: "todo"
    },
    {
        title: "Build Navigation Bar",
        description: "Develop the main navigation bar for the project.",
        priority: "Medium Priority",
        dueDate: "",
        status: "progress"
    },
    {
        title: "Test Login Page",
        description: "Check the login form and test its functionality.",
        priority: "High Priority",
        dueDate: "",
        status: "done"
    },
    {
        title: "Write Project Documentation",
        description: "Prepare basic documentation for the application.",
        priority: "Low Priority",
        dueDate: "",
        status: "todo"
    },
    {
        title: "Review Website Layout",
        description: "Review the layout and check responsiveness.",
        priority: "Medium Priority",
        dueDate: "",
        status: "progress"
    }
];

importButton.addEventListener("click", function() {

    if (tasks.some(task => task.isStarterData)) {
        alert("Starter data has already been imported!");
        return;
    }

    const importedTasks = starterTasks.map((task, index) => ({
        ...task,
        id: "starter-" + Date.now() + "-" + index,
        isStarterData: true
    }));

    tasks.push(...importedTasks);

    saveTasks();
    renderTasks();

    alert("Starter data imported successfully!");
});

// UPDATE DASHBOARD

function updateDashboard() {
    const total = tasks.length;

    const todo = tasks.filter(task => task.status === "todo").length;
    const progress = tasks.filter(task => task.status === "progress").length;
    const done = tasks.filter(task => task.status === "done").length;

    const percentage = total === 0
        ? 0
        : Math.round((done / total) * 100);

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("todoTasks").textContent = todo;
    document.getElementById("progressTasks").textContent = progress;
    document.getElementById("doneTasks").textContent = done;

    document.getElementById("progressPercentage").textContent =
        percentage + "%";

    document.getElementById("progressFill").style.width =
        percentage + "%";
}

// UPDATE COLUMN COUNTS

function updateCounts() {
    Object.entries(columns).forEach(([status, column]) => {
        column.querySelector(".task-count").textContent =
            tasks.filter(task => task.status === status).length;
    });
}

// RESET FORM

function resetForm() {
    form.reset();
    editingId = null;
    submitButton.textContent = "+ Add Task";
}

// RENDER TASKS

function renderTasks() {
    Object.values(columns).forEach(column => {
        column.querySelectorAll(".task-card").forEach(card => card.remove());

        const message = column.querySelector(".no-search-results");
        if (message) message.remove();
    });

    tasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";
        card.draggable = true;

        card.dataset.searchText = (
            task.title + " " +
            (task.description || "") + " " +
            (task.priority || "")
        ).toLowerCase();

        const heading = document.createElement("h3");
        heading.textContent = task.title;

        const description = document.createElement("p");
        description.className = "description";
        description.textContent = task.description || "No description added";

        const priority = document.createElement("span");
        priority.className = "priority";

        if (task.priority === "High Priority") {
            priority.classList.add("priority-high");
        } else if (task.priority === "Medium Priority") {
            priority.classList.add("priority-medium");
        } else {
            priority.classList.add("priority-low");
        }

        priority.textContent = task.priority;

        const dueDate = document.createElement("p");
        dueDate.className = "due-date";
        dueDate.textContent = task.dueDate
            ? "Due: " + task.dueDate
            : "No due date";

        // EDIT BUTTON

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", function() {
            document.getElementById("taskTitle").value = task.title;
            document.getElementById("taskDescription").value = task.description || "";
            document.getElementById("taskPriority").value = task.priority;
            document.getElementById("taskDueDate").value = task.dueDate || "";
            document.getElementById("taskStatus").value = task.status;

            editingId = task.id;
            submitButton.textContent = "Update Task";

            form.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });

        // DELETE BUTTON

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function() {
            if (confirm("Are you sure you want to delete this task?")) {
                tasks = tasks.filter(item => item.id !== task.id);

                if (editingId === task.id) resetForm();

                saveTasks();
                renderTasks();
            }
        });

        const actions = document.createElement("div");
        actions.className = "task-actions";
        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        card.appendChild(heading);
        card.appendChild(description);
        card.appendChild(priority);
        card.appendChild(dueDate);
        card.appendChild(actions);

        // DRAG AND DROP

        card.addEventListener("dragstart", function(event) {
            draggedId = task.id;
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", task.id);

            setTimeout(() => {
                card.style.opacity = "0.4";
            }, 0);
        });

        card.addEventListener("dragend", function() {
            card.style.opacity = "1";
            draggedId = null;
        });

        columns[task.status].appendChild(card);
    });

    Object.keys(columns).forEach(status => filterColumn(status));

    updateCounts();
    updateDashboard();
}

// ADD AND UPDATE TASKS

form.addEventListener("submit", function(event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value.trim();
    const description = document.getElementById("taskDescription").value.trim();
    const priority = document.getElementById("taskPriority").value;
    const dueDate = document.getElementById("taskDueDate").value;
    const status = document.getElementById("taskStatus").value;

    if (!title) {
        alert("Please enter a task title!");
        return;
    }

    if (editingId !== null) {
        const task = tasks.find(item => item.id === editingId);

        if (task) {
            task.title = title;
            task.description = description;
            task.priority = priority;
            task.dueDate = dueDate;
            task.status = status;
        }
    } else {
        tasks.push({
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            title,
            description,
            priority,
            dueDate,
            status
        });
    }

    saveTasks();
    resetForm();
    renderTasks();
});

// DRAG AND DROP COLUMNS

Object.entries(columns).forEach(([status, column]) => {
    column.addEventListener("dragover", function(event) {
        event.preventDefault();
        column.style.background = "#E0E7FF";
    });

    column.addEventListener("dragleave", function(event) {
        if (!column.contains(event.relatedTarget)) {
            column.style.background = "";
        }
    });

    column.addEventListener("drop", function(event) {
        event.preventDefault();
        column.style.background = "";

        const id = draggedId || event.dataTransfer.getData("text/plain");
        const task = tasks.find(item => item.id === id);

        if (task) {
            task.status = status;
            saveTasks();
            renderTasks();
        }

        draggedId = null;
    });
});

// START APPLICATION

loadTasks();
renderTasks();