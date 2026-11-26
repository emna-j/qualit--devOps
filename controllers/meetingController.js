import Meeting from "../models/Meeting.js";

const meetingController = {
  createMeeting: async (req, res) => {
    const { title, agenda, datePlanned, userStory, task, reportVersion } = req.body;
    const meeting = new Meeting({
      title,
      agenda,
      datePlanned,
      userStory,
      task,
      reportVersion,
      createdBy: req.auth.userId
    });
    await meeting.save();
    res.status(201).json(meeting);
  },

  getMeetings: async (req, res) => {
    const meetings = await Meeting.find();
    res.json(meetings);
  },

  getMeetingById: async (req, res) => {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });
    res.json(meeting);
  },

  updateMeeting: async (req, res) => {
    const meeting = await Meeting.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });
    res.json(meeting);
  },

  deleteMeeting: async (req, res) => {
    const meeting = await Meeting.findByIdAndDelete(req.params.id);
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });
    res.json({ message: "Meeting deleted successfully" });
  }
  
};

export default meetingController;
