import swaggerJSDoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

// Swagger configuration
const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "PFE Management API",
      version: "1.0.0",
      description: "Backend API for PFE Project Management System",
      contact: {
        name: "Team A",
        email: "team-a@school.com",
      },
    },
    servers: [
      {
        url: "http://localhost:5000",
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },

      schemas: {
        // ==========================
        // 📌 ReportVersion Schema
        // ==========================
        ReportVersion: {
          type: "object",
          properties: {
            _id: { type: "string" },
            project: { type: "string" },
            fichier: { type: "string" },
            version: { type: "string" },
            notes: { type: "string" },
            dateDepot: { type: "string", format: "date-time" },
            uploadedBy: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },

        // ==========================
        // 📌 ReportHTML Schema
        // ==========================
        ReportHTML: {
          type: "object",
          properties: {
            _id: { type: "string" },
            project: { type: "string" },
            sprint: { type: "string", nullable: true },
            typeHTML: {
              type: "string",
              enum: ["Sprint", "Global"],
            },
            chemin: { type: "string" },
            dateGeneration: {
              type: "string",
              format: "date-time",
            },
            generatedDataSnapshot: {
              type: "object",
              additionalProperties: true,
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },

        // ==========================
        // 📌 Error Response Schema
        // ==========================
        Error: {
          type: "object",
          properties: {
            status: { type: "string", example: "error" },
            message: { type: "string", example: "Une erreur est survenue" },
          },
        },
      },
    },
  },

  // where to find API docs
  apis: ["./routes/*.js", "./controllers/*.js"],
};

const swaggerSpec = swaggerJSDoc(options);

const swaggerDocs = (app) => {
  // Swagger page
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // Docs in JSON format
  app.get("/api-docs.json", (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.send(swaggerSpec);
  });

  console.log("📚 Swagger docs available at http://localhost:5000/api-docs");
};

export default swaggerDocs;
