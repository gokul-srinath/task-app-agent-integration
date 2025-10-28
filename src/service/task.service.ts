import Task from "../models/Tasks";

export default class TaskService {
  static async createTask(payload: {
    title: string;
    description?: string;
    dueDate?: Date | string | null;
    ownerId?: number | null;
  }) {
    const { title, description, dueDate, ownerId } = payload;
    const task = await Task.create({
      title,
      description,
      dueDate: dueDate ?? null,
      ownerId: ownerId ?? null
    } as any);
    return task;
  }

  static async listTasks() {
    const tasks = await Task.findAll();
    return tasks;
  }

  static async getTaskById(id: number) {
    const task = await Task.findByPk(id);
    return task;
  }

  static async updateTask(id: number, updates: Partial<{ title: string; description: string; status: string; dueDate?: Date | string | null; ownerId?: number | null; }>) {
    const task = await Task.findByPk(id);
    if (!task) return null;
    await task.update(updates as any);
    return task;
  }

  static async deleteTask(id: number) {
    const deleted = await Task.destroy({ where: { id } });
    return deleted; // number of rows deleted
  }

  // Example: list tasks for a specific user
  static async listTasksForUser(userId: number) {
    const tasks = await Task.findAll({ where: { ownerId: userId } });
    return tasks;
  }
}
