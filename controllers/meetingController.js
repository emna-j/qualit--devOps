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
    const meetings = await Meeting.find({ createdBy: req.auth.userId });
    res.json(meetings);
  },

  getMeetingById: async (req, res) => {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });

    if (meeting.createdBy.toString() !== req.auth.userId)
      return res.status(403).json({
        message: "You are not authorized to view this meeting.",
      });

    res.json(meeting);
  },

  updateMeeting: async (req, res) => {
    // 1. Récupérer le meeting existant avec findById
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting)
      return res.status(404).json({ message: "Meeting not found" });

    // 2. Check createdBy before any mutation
    if (meeting.createdBy.toString() !== req.auth.userId)
      return res.status(403).json({
        message: "You are not authorized to update this meeting.",
      });

    // 3. Only after the check, perform the update with explicit allowed fields
    const {
      title,
      agenda,
      datePlanned,
      dateCompleted,
      userStory,
      task,
      reportVersion,
    } = req.body;

    const updatedMeeting = await Meeting.findByIdAndUpdate(
      req.params.id,
      {
        ...(title !== undefined && { title }),
        ...(agenda !== undefined && { agenda }),
        ...(datePlanned !== undefined && { datePlanned }),
        ...(dateCompleted !== undefined && { dateCompleted }),
        ...(userStory !== undefined && { userStory }),
        ...(task !== undefined && { task }),
        ...(reportVersion !== undefined && { reportVersion }),
      },
      { new: true, runValidators: true }
    );
    res.json(updatedMeeting);
  },

  deleteMeeting: async (req, res) => {
    // 1. Récupérer le meeting existant avec findById
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting)
      return res.status(404).json({ message: "Meeting not found" });

    // 2. Check createdBy before any deletion
    if (meeting.createdBy.toString() !== req.auth.userId)
      return res.status(403).json({
        message: "You are not authorized to delete this meeting.",
      });

    // 3. Only after the check, perform the deletion
    await Meeting.findByIdAndDelete(req.params.id);
    res.json({ message: "Meeting deleted successfully" });
  }
};

export default meetingController;
