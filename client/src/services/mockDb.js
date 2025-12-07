import { API, loginUser, registerUser, applyAsDoctor, fetchUsers, updateUser, fetchAppointments, createAppointment, updateAppointment, fetchSlots } from './api';
import { UserRole } from '../constants';

export const mockDb = {
  getConnectionStatus: () => ({ type: 'Server Connected', status: 'Online' }),

  login: async (email, password) => {
    try {
      const { data } = await loginUser({ email, password });
      localStorage.setItem('docspot_token', data.token);
      const user = { ...data.result, id: data.result._id };
      localStorage.setItem('docspot_session', JSON.stringify(user));
      return user;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  },

  logout: async () => {
    localStorage.removeItem('docspot_token');
    localStorage.removeItem('docspot_session');
  },

  getSession: async () => {
    const user = localStorage.getItem('docspot_session');
    return user ? JSON.parse(user) : null;
  },

  registerPatient: async (name, email, password, age, gender, bloodGroup, phone) => {
    try {
      const { data } = await registerUser({
        name, email, password, role: 'patient', age, gender, bloodGroup, phone
      });
      localStorage.setItem('docspot_token', data.token);
      const user = { ...data.result, id: data.result._id };
      localStorage.setItem('docspot_session', JSON.stringify(user));
      return user;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Registration failed');
    }
  },

  applyAsDoctor: async (applicationData) => {
    try {
      const { data } = await applyAsDoctor(applicationData);
      return data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Application failed');
    }
  },

  getAllUsers: async () => {
    try {
      const { data } = await fetchUsers();
      return data.map(u => ({ ...u, id: u._id }));
    } catch (e) { return []; }
  },

  getDoctors: async () => {
    try {
      const { data } = await API.get('/users?role=doctor');
      // Flatten the nested structure for UI consumption
      return data.map(doc => ({
        id: doc._id,
        userId: doc.userId?._id,
        name: doc.fullname || doc.userId?.name,
        email: doc.email || doc.userId?.email,
        avatar: doc.userId?.avatar,
        phone: doc.phone_doc,
        specialization: doc.specialization,
        hospital: doc.hospital,
        fees: doc.fees,
        experience: doc.experience,
        rating: doc.rating,
        reviews: doc.reviews,
        about: doc.about,
        availableDays: doc.availableDays || [],
        startTime: doc.startTime,
        endTime: doc.endTime,
        accountStatus: doc.status_doc
      }));
    } catch (e) { console.error(e); return []; }
  },

  updateUser: async (id, updates) => {
    const { data } = await updateUser(id, updates);
    const updated = { ...data, id: data._id };
    const session = JSON.parse(localStorage.getItem('docspot_session') || '{}');
    if (session.id === id || session._id === id) {
      localStorage.setItem('docspot_session', JSON.stringify(updated));
    }
    return updated;
  },

  createAppointment: async (apt) => {
    const { data } = await createAppointment(apt);
    return { ...data, id: data._id };
  },

  getAppointments: async (userId, role) => {
    try {
      const { data } = await fetchAppointments();
      const mapped = data.map(a => ({
        ...a,
        id: a._id,
        patientName: a.patientId?.name || a.patientName,
        doctorName: a.doctorId?.fullname || a.doctorId?.userId?.name || a.doctorName,
        doctorAvatar: a.doctorId?.userId?.avatar || a.doctorAvatar
      }));

      if (role === UserRole.PATIENT) {
        return mapped.filter(a => a.patientId?._id === userId || a.patientId === userId);
      }
      if (role === UserRole.DOCTOR) {
        return mapped.filter(a => a.doctorId?._id === userId || a.doctorId === userId || a.doctorId?.userId?._id === userId);
      }
      return mapped;
    } catch (e) { console.error(e); return []; }
  },

  getAllAppointments: async () => {
    try {
      const { data } = await fetchAppointments();
      return data.map(a => ({ ...a, id: a._id }));
    } catch (e) { return []; }
  },

  updateAppointmentStatus: async (id, status, extras = {}) => {
    await updateAppointment(id, { status, ...extras });
  },

  generateSlots: async (doctorId, date) => {
    try {
      const { data } = await fetchSlots(doctorId, date);
      return data;
    } catch (e) { return []; }
  },

  getActiveCall: () => null,
  initiateCall: async () => ({ id: 'call-1', status: 'ringing' }),
  answerCall: async () => { },
  rejectCall: async () => { },
  endCall: async () => { },

  getAppointmentById: async (id) => {
    try {
      const { data } = await fetchAppointments();
      const appointment = data.find(a => a._id === id || a.id === id);
      if (!appointment) return null;
      return {
        ...appointment,
        id: appointment._id,
        patientName: appointment.patientId?.name || appointment.patientName,
        doctorName: appointment.doctorId?.fullname || appointment.doctorId?.userId?.name || appointment.doctorName,
        doctorAvatar: appointment.doctorId?.userId?.avatar || appointment.doctorAvatar
      };
    } catch (e) {
      console.error(e);
      return null;
    }
  },

  getMessages: async (appointmentId) => {
    // In a real app, this would fetch from the server
    // For now, return from localStorage
    const messagesKey = `docspot_messages_${appointmentId}`;
    const messages = localStorage.getItem(messagesKey);
    return messages ? JSON.parse(messages) : [];
  },

  sendMessage: async (message) => {
    // In a real app, this would send to the server via WebSocket
    // For now, save to localStorage
    const messagesKey = `docspot_messages_${message.appointmentId}`;
    const messages = await mockDb.getMessages(message.appointmentId);
    messages.push(message);
    localStorage.setItem(messagesKey, JSON.stringify(messages));
    return message;
  },

  getChatHistory: async () => [],
  saveMessage: async () => { },
  getSystemLogs: async () => [],
  getCallRecords: async () => [],
  getDoctorRevenue: async (doctorId) => 1250,
  addReview: async () => { },
  addTip: async () => { },
  getAnalytics: async () => ({
    users: { total: 10, today: 2, week: 5, month: 10 },
    finance: { total: 5000, today: 200, week: 1500, month: 5000 }
  }),
  getDeepContext: async (user) => `Context for ${user.name}`
};