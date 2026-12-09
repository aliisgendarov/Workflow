const dialog = document.querySelector("#task-dialog");
const form = document.querySelector("#task-form");
const template = document.querySelector("#task-template");
const menu = document.querySelector("#task-menu");

const newTaskBtn = document.querySelector("#new-task-btn");
const cancelBtn = document.querySelector("#cancel-btn");
const editTaskBtn = document.querySelector("#edit-task-btn");
const deleteTaskBtn = document.querySelector("#delete-task-btn");

const dialogTitle = document.querySelector("#dialog-title");


let tasks = [];



let editingTaskId = null;
let selectedTaskId = null;

const themeBtn = document.querySelector("#theme-btn");

const systemTheme = window.matchMedia("(prefers-color-scheme:dark)");

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    themeBtn.textContent =
        theme === "dark" ? "🌕" : "🌙";
}

function initializeTheme() {
    const savedTheme = localStorage.getItem("taskflow-theme");

    const defaultTheme = systemTheme.matches ? "dark" : "light";

    applyTheme(savedTheme || defaultTheme);
}

initializeTheme();

themeBtn.addEventListener("click", () => {
    const currentTheme =
        document.documentElement.dataset.theme;

    const newTheme = currentTheme === "dark" ? "light" : "dark";

    localStorage.setItem("taskflow-theme", newTheme);

    applyTheme(newTheme);

});

systemTheme.addEventListener("change", event => {
    const savedTheme = localStorage.getItem("taskflow-theme");

    if (!savedTheme) {
        applyTheme(event.matches ? "dark" : "light");
    }
})

const LocalStorageKey = "taskflow-tasks";

function saveTasks() {
    localStorage.setItem(LocalStorageKey, JSON.stringify(tasks));
}

function loadTasks() {
    const data = localStorage.getItem(LocalStorageKey);

    return data ? JSON.parse(data) : [];
}

tasks = loadTasks();

if (tasks.length > 0) {
    tasks.forEach((task) => {
        renderTasks(task.id, false);
    })
}


newTaskBtn.addEventListener("click", () => {
    editingTaskId = null;

    dialogTitle.textContent = "Create Task";

    form.reset();

    dialog.showModal();
});

cancelBtn.addEventListener("click", () => {
    dialog.close();
});

form.addEventListener("submit", event => {
    event.preventDefault();

    const formData = new FormData(form);

    const taskData = Object.fromEntries(formData);

    // console.log(taskData);

    taskData.title = taskData.title.trim();

    if (!taskData.title) {
        return;
    }
    let task = null;
    console.log("editingTaskId", editingTaskId);
    if (editingTaskId) {
        deleteCard(editingTaskId, true);
        updateTask(editingTaskId, taskData);
        renderTasks(editingTaskId, false);
        showToast("Task updated successfully");
    }
    else {
        task = createTask(taskData);
        renderTasks(task.id);
        showToast("Task created successfully");
    }
    console.log("task", task);

    dialog.close();
    form.reset();

    editingTaskId = null;

});

function updateTask(id, taskData) {
    tasks = tasks.map((task) => {
        if (task.id === id) {
            return {
                ...task,
                ...taskData
            }
        }
        return task;
    });

    saveTasks();
}

function createTask(taskData) {
    const task = {
        id: crypto.randomUUID(),
        ...taskData,
        createdAt: new Date().toISOString()
    };

    tasks.push(task);

    saveTasks();
    return task;
}

function renderTasks(id, animation = true) {

    const columns = document.querySelectorAll('.column');

    columns.forEach(column => {
        const taskList = column.querySelector('.task-list');

        const status = column.dataset.status;

        const task = tasks.find(t => t.id === id);

        if (task.status === status) {

            const card = createTaskCard(task, animation);
            taskList.append(card);
        }

    });

    renderStatistics();
}

function createTaskCard(task, animation) {
    const fragment = template.content.cloneNode(true);

    const card = fragment.querySelector('.task-card');

    card.draggable = true;

    if (!animation) {
        card.classList.remove('animate__backInDown');
        card.classList.add('animate__jello');
    }
    else {
        card.classList.add('animate__backInDown');
    }
    card.dataset.id = task.id;

    card.querySelector('.task-title').textContent = task.title;
    card.querySelector('.task-description').textContent = task.description;

    const priority = card.querySelector('.priority');

    priority.textContent = task.priority;
    priority.dataset.priority = task.priority;

    card.querySelector('.deadline').textContent =
        task.deadline || 'No Deadline';


    const menuBtn = card.querySelector('.menu-btn');
    menuBtn.addEventListener('click', () => {
        selectedTaskId = task.id;
        console.log("selectedTaskId in menuBtn click : ", selectedTaskId);

        const rect = menuBtn.getBoundingClientRect();

        menu.style.top =
            `${Math.min(rect.bottom + 5, window.innerHeight - 110)}px`;

        menu.style.left =
            `${Math.max(8, rect.right - 160)}px`;
    })

    card.addEventListener("dragstart", event => {
        event.dataTransfer.setData("text/plain", task.id);

        event.dataTransfer.effectAllowed = "move";

        card.classList.add("dragging");
    });

    card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
    })

    return card;

}

function initializeDragAndDrop() {

    const columns = document.querySelectorAll(".column");

    columns.forEach((column) => {

        column.addEventListener("dragover", event => {
            event.preventDefault();

            event.dataTransfer.dropEffect = "move";

            column.classList.add("drag-over");
        });

        column.addEventListener("dragleave", event => {
            if (!column.contains(event.relatedTarget)) {
                column.classList.remove("drag-over");
            }
        });

        column.addEventListener("drop", event => {
            event.preventDefault();

            column.classList.remove("drag-over");

            const id = event.dataTransfer.getData("text/plain");

            const newStatus = column.dataset.status;

            moveTask(id, newStatus);

            showToast("Task moved other column", "info");
        })

    })

}

initializeDragAndDrop();

function moveTask(id, newStatus) {

    const task = tasks.find(task => task.id === id);

    if (!task || task.status == newStatus) {
        return;
    }

    updateTask(id, {
        status: newStatus
    });

    const card = document.querySelector(
        `.task-card[data-id="${id}"]`
    );

    const taskList = document.querySelector(
        `.column[data-status="${newStatus}"] .task-list`)
        ;

    card.classList.remove('animate__backInDown');
    card.classList.add('animate__wobble');

    if (card && taskList) {
        taskList.append(card);
    }

    renderStatistics();

}

function renderStatistics() {

    const total = tasks.length;

    const progress = tasks.filter(task => {
        return task.status === 'progress'
    }).length;

    const completed = tasks.filter(task => {
        return task.status === 'completed'
    }).length;


    document.querySelector('#total-count').textContent = total;
    document.querySelector('#progress-count').textContent = progress;
    document.querySelector('#completed-count').textContent = completed;

    renderProgress();
}

deleteTaskBtn.addEventListener("click", () => {
    menu.hidePopover();

    const isConfirmed = confirm("Are you sure you want to delete this task ?");

    if (!isConfirmed) {
        return;
    }

    deleteTask(selectedTaskId);
})

function deleteCard(id, animation = true) {
    const card = document.querySelector(`[data-id="${id}"]`);

    if (animation) {
        card.classList.remove('animate__backInDown');
        card.classList.add('animate__jello');
    }

    card?.remove();

    selectedTaskId = null;
    renderStatistics();

}

function deleteTask(id, animation = true) {
    const card = document.querySelector(`[data-id="${id}"]`);

    if (animation) {
        card.classList.remove('animate__backInDown');
        card.classList.add('animate__backOutUp');
    }

    setTimeout(() => {

        card?.remove();

        tasks = tasks.filter(task => task.id !== id);
        showToast("Task deleted successfully");

        saveTasks();

        selectedTaskId = null;
        renderStatistics();
    }, 200);

}

editTaskBtn.addEventListener("click", () => {

    const task = tasks.find(t => t.id === selectedTaskId);
    console.log("Edit Task", task);
    if (!task) {
        return;
    }

    editingTaskId = task.id;
    console.log("Edit task id", editingTaskId);

    dialogTitle.textContent = 'Edit Task';

    form['title'].value = task.title;
    form['description'].value = task.description;
    form['priority'].value = task.priority;
    form['status'].value = task.status;
    form['deadline'].value = task.deadline;

    menu.hidePopover();

    dialog.showModal();


});


const searchInput = document.querySelector("#search-input");
const priorityFilter = document.querySelector("#priority-filter");

function filterTasks() {
    console.log("test");
    const search = searchInput.value.trim().toLowerCase();

    const priority = priorityFilter.value;

    tasks.forEach(task => {

        const matchesSearch =
            task.title.toLowerCase().includes(search) ||
            (task.description || "").toLowerCase().includes(search);

        const matchesPriority =
            priority === "all" || task.priority === priority;

        const card = document.querySelector(
            `.task-card[data-id="${task.id}"]`
        );

        if (card) {
            card.hidden = !(matchesSearch && matchesPriority);
        }
    })
}


function debounce(callback, delay = 300) {
    let timerId;

    return function (...args) {
        clearTimeout(timerId);

        timerId = setTimeout(() => {
            callback(...args);
        }, delay);
    }
}

searchInput.addEventListener("input", debounce(filterTasks, 300));
priorityFilter.addEventListener("change", filterTasks);

function renderProgress() {
    const total = tasks.length;

    const completed = tasks.
        filter(task => task.status === "completed")?.length;

    const percentage = total === 0 ? 0 :
        Math.round(completed / total * 100);

    const chart = document.querySelector("#progress-chart");

    chart.style.setProperty(
        "--progress",
        `${percentage}%`
    );

    chart.setAttribute("aria-valuenow",
        percentage
    );

    document.querySelector("#progress-value")
        .textContent = `${percentage}%`;


}

const toast = document.querySelector("#toast");

let toastTimer;

function showToast(message, type = "success") {
    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.dataset.type = type;

    if (!toast.matches(":popover-open")) {
        toast.showPopover();
    }

    toastTimer = setTimeout(() => {
        toast.hidePopover();
    }, 3000);
}