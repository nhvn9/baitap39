const STORAGE_KEY = 'clinicCare_appointments';

function getAppointments() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function saveAppointments(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// Tạo mã lịch hẹn: CC-[Mã Ngẫu nhiên 4 chữ số]-[NgàyThángNăm]
function generateAppointmentCode(dateString) {
    const random4Digits = Math.floor(1000 + Math.random() * 9000);
    const [year, month, day] = dateString.split('-');
    return `CC-${random4Digits}-${day}${month}${year}`;
}

function formatDisplayDate(dateString) {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
}

// 1. GIAO DIỆN ĐẶT LỊCH (index.html)
const bookingForm = document.getElementById('bookingForm');

if (bookingForm) {
    const examDateInput = document.getElementById('examDate');
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayStr = `${yyyy}-${mm}-${dd}`;
    examDateInput.setAttribute('min', todayStr);

    const setError = (inputId, errId, message) => {
        const input = document.getElementById(inputId);
        const err = document.getElementById(errId);
        if (message) {
            input.classList.add('invalid');
            err.textContent = message;
        } else {
            input.classList.remove('invalid');
            err.textContent = '';
        }
    };

    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = document.getElementById('patientName').value.trim();
        const phone = document.getElementById('patientPhone').value.trim();
        const email = document.getElementById('patientEmail').value.trim();
        const department = document.getElementById('department').value;
        const examDate = examDateInput.value;
        const timeSlot = document.getElementById('timeSlot').value;
        const symptoms = document.getElementById('symptoms').value.trim();

        let isValid = true;

        if (!name) {
            setError('patientName', 'errName', 'Vui lòng nhập họ tên bệnh nhân.');
            isValid = false;
        } else {
            setError('patientName', 'errName', '');
        }

        const vnPhoneRegex = /^0\d{9}$/;
        if (!phone) {
            setError('patientPhone', 'errPhone', 'Vui lòng nhập số điện thoại.');
            isValid = false;
        } else if (!vnPhoneRegex.test(phone)) {
            setError('patientPhone', 'errPhone', 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.');
            isValid = false;
        } else {
            setError('patientPhone', 'errPhone', '');
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email) {
            setError('patientEmail', 'errEmail', 'Vui lòng nhập địa chỉ email.');
            isValid = false;
        } else if (!emailRegex.test(email)) {
            setError('patientEmail', 'errEmail', 'Định dạng email không hợp lệ.');
            isValid = false;
        } else {
            setError('patientEmail', 'errEmail', '');
        }

        if (!department) {
            setError('department', 'errDept', 'Vui lòng chọn khoa khám.');
            isValid = false;
        } else {
            setError('department', 'errDept', '');
        }

        if (!examDate) {
            setError('examDate', 'errDate', 'Vui lòng chọn ngày khám.');
            isValid = false;
        } else if (examDate < todayStr) {
            setError('examDate', 'errDate', 'Không được chọn ngày trong quá khứ.');
            isValid = false;
        } else {
            setError('examDate', 'errDate', '');
        }

        if (!timeSlot) {
            setError('timeSlot', 'errTime', 'Vui lòng chọn khung giờ khám.');
            isValid = false;
        } else {
            setError('timeSlot', 'errTime', '');
        }

        if (!symptoms) {
            setError('symptoms', 'errSymptoms', 'Vui lòng nhập triệu chứng bệnh.');
            isValid = false;
        } else {
            setError('symptoms', 'errSymptoms', '');
        }

        if (!isValid) return;

        const code = generateAppointmentCode(examDate);
        const newAppointment = {
            id: code,
            name,
            phone,
            email,
            department,
            examDate,
            timeSlot,
            symptoms,
            status: 'Chờ xác nhận',
            createdAt: Date.now()
        };

        const appointments = getAppointments();
        appointments.unshift(newAppointment);
        saveAppointments(appointments);

        document.getElementById('generatedCode').textContent = code;
        document.getElementById('successModal').classList.add('show');
        bookingForm.reset();
    });

    const closeModalBtn = document.getElementById('closeModalBtn');
    const modalOverlay = document.getElementById('successModal');

    closeModalBtn.addEventListener('click', () => modalOverlay.classList.remove('show'));
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) modalOverlay.classList.remove('show');
    });
}

// 2. GIAO DIỆN QUẢN LÝ (admin.html)
const tableBody = document.getElementById('appointmentTableBody');

if (tableBody) {
    const searchInput = document.getElementById('searchInput');
    const sortOrder = document.getElementById('sortOrder');
    const emptyState = document.getElementById('emptyState');
    const totalCount = document.getElementById('totalCount');

    const getStatusBadgeClass = (status) => {
        if (status === 'Đã xác nhận') return 'status-confirmed';
        if (status === 'Đã hủy') return 'status-cancelled';
        return 'status-pending';
    };

    function renderAppointments() {
        let list = getAppointments();
        const keyword = searchInput.value.trim().toLowerCase();
        const sortType = sortOrder.value;

        if (keyword) {
            list = list.filter(item =>
                item.id.toLowerCase().includes(keyword) ||
                item.phone.includes(keyword)
            );
        }

        if (sortType === 'asc') {
            list.sort((a, b) => a.examDate.localeCompare(b.examDate));
        } else if (sortType === 'desc') {
            list.sort((a, b) => b.examDate.localeCompare(a.examDate));
        }

        totalCount.textContent = `Tổng: ${list.length} lịch hẹn`;
        tableBody.innerHTML = '';

        if (list.length === 0) {
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';

        list.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.id}</strong></td>
                <td>${item.name}</td>
                <td>${item.phone}</td>
                <td>${item.department}</td>
                <td>
                    <div><strong>${formatDisplayDate(item.examDate)}</strong></div>
                    <small style="color: #64748b;">${item.timeSlot}</small>
                </td>
                <td>
                    <span class="status-pill ${getStatusBadgeClass(item.status)}">
                        ${item.status}
                    </span>
                </td>
                <td>
                    <select class="status-select" data-id="${item.id}">
                        <option value="Chờ xác nhận" ${item.status === 'Chờ xác nhận' ? 'selected' : ''}>Chờ xác nhận</option>
                        <option value="Đã xác nhận" ${item.status === 'Đã xác nhận' ? 'selected' : ''}>Đã xác nhận</option>
                        <option value="Đã hủy" ${item.status === 'Đã hủy' ? 'selected' : ''}>Đã hủy</option>
                    </select>
                </td>
            `;
            tableBody.appendChild(tr);
        });
    }

    tableBody.addEventListener('change', (e) => {
        if (e.target.classList.contains('status-select')) {
            const targetId = e.target.getAttribute('data-id');
            const newStatus = e.target.value;

            const appointments = getAppointments();
            const index = appointments.findIndex(item => item.id === targetId);
            if (index !== -1) {
                appointments[index].status = newStatus;
                saveAppointments(appointments);
                renderAppointments();
            }
        }
    });

    searchInput.addEventListener('input', renderAppointments);
    sortOrder.addEventListener('change', renderAppointments);
    renderAppointments();
}