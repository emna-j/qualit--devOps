import { describe, test, expect } from "@jest/globals";
import { isProjectMember, getTaskProject } from "../../utils/accessControl.js";

describe("isProjectMember", () => {
  const project = {
    _id: "p1",
    student: "student1",
    companySupervisor: "company1",
    universitySupervisor: "university1",
  };

  test("accepts the student of the project", () => {
    expect(isProjectMember(project, "student1", "student")).toBe(true);
  });

  test("accepts the company supervisor of the project", () => {
    expect(isProjectMember(project, "company1", "company_supervisor")).toBe(true);
  });

  test("accepts the university supervisor of the project", () => {
    expect(isProjectMember(project, "university1", "university_supervisor")).toBe(
      true
    );
  });

  test("rejects a student who is not the project student", () => {
    expect(isProjectMember(project, "student2", "student")).toBe(false);
  });

  test("rejects a supervisor assigned to another project", () => {
    expect(isProjectMember(project, "company2", "company_supervisor")).toBe(false);
    expect(
      isProjectMember(project, "university2", "university_supervisor")
    ).toBe(false);
  });

  test("rejects when the project has no supervisor assigned", () => {
    expect(
      isProjectMember({ _id: "p2", student: "student1" }, "company1", "company_supervisor")
    ).toBe(false);
  });

  test("rejects a missing project or an unknown role", () => {
    expect(isProjectMember(null, "student1", "student")).toBe(false);
    expect(isProjectMember(project, "student1", "admin")).toBe(false);
  });

  test("compares populated ObjectId-like references by string value", () => {
    const withObjects = { _id: { toString: () => "p1" }, student: { _id: "student1" } };
    expect(isProjectMember(withObjects, "student1", "student")).toBe(true);
  });
});

describe("getTaskProject", () => {
  test("returns the project through userStory -> sprint -> project", () => {
    const project = { _id: "p1", universitySupervisor: "u1" };
    const task = { userStory: { sprint: { project } } };
    expect(getTaskProject(task)).toBe(project);
  });

  test("returns a minimal project when only the id is populated", () => {
    const task = { userStory: { sprint: { project: "p1" } } };
    expect(getTaskProject(task)).toEqual({ _id: "p1" });
  });

  test("returns null when the chain is broken", () => {
    expect(getTaskProject(null)).toBeNull();
    expect(getTaskProject({})).toBeNull();
    expect(getTaskProject({ userStory: "u1" })).toBeNull();
    expect(getTaskProject({ userStory: { sprint: null } })).toBeNull();
    expect(getTaskProject({ userStory: { sprint: { project: null } } })).toBeNull();
  });
});
