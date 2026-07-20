import { describe, expect, test } from "bun:test";
import workflowDefinition from "../../docker/n8n/taskfence-security-alert-workflow.json";

type WorkflowNode = (typeof workflowDefinition.nodes)[number];

function requireWorkflowNode(nodeName: string): WorkflowNode {
  const matchingNode = workflowDefinition.nodes.find(
    (workflowNode) => workflowNode.name === nodeName,
  );
  if (!matchingNode) {
    throw new Error(`The n8n workflow is missing its ${nodeName} node.`);
  }
  return matchingNode;
}

describe("TaskFence n8n security-alert workflow artifact", () => {
  test("carries the stable identifier required by n8n CLI imports", () => {
    expect(workflowDefinition.id).toBe(
      "26fdd3ce-8ed6-4b6b-ae5b-fb8d488f928e",
    );
  });

  test("preserves the byte-exact body before HMAC verification", () => {
    const webhookNode = requireWorkflowNode("Receive Signed TaskFence Alert");
    expect(webhookNode.type).toBe("n8n-nodes-base.webhook");
    expect(webhookNode.parameters.options).toEqual({ rawBody: true });

    const verificationNode = requireWorkflowNode(
      "Verify Signature and Disclosure Shape",
    );
    expect(verificationNode.type).toBe("n8n-nodes-base.code");
    expect(verificationNode.parameters.jsCode).toContain(
      "crypto.timingSafeEqual",
    );
    expect(verificationNode.parameters.jsCode).toContain(
      "TASKFENCE_SECURITY_ALERT_WEBHOOK_HMAC_SECRET",
    );
    expect(verificationNode.parameters.jsCode).toContain(
      "taskfence-public-demo-security",
    );
    expect(verificationNode.parameters.jsCode).toContain(
      "verified-client-milestone-reached",
    );
  });

  test("returns an explicit unauthorized response without reaching Gmail when verification fails", () => {
    const verificationNode = requireWorkflowNode(
      "Verify Signature and Disclosure Shape",
    );
    expect(verificationNode.onError).toBe("continueErrorOutput");

    const verificationConnections =
      workflowDefinition.connections["Verify Signature and Disclosure Shape"]
        ?.main;
    expect(verificationConnections?.[0]?.[0]?.node).toBe(
      "Send Reduced Alert Through Gmail",
    );
    expect(verificationConnections?.[1]?.[0]?.node).toBe(
      "Reject Unverified Alert",
    );

    const rejectionNode = requireWorkflowNode("Reject Unverified Alert");
    expect(rejectionNode.type).toBe("n8n-nodes-base.respondToWebhook");
    expect(rejectionNode.parameters.options.responseCode).toBe(401);
    expect(rejectionNode.parameters.responseBody).toContain("invalid_alert");
  });

  test("contains no exported credential or recipient address", () => {
    const serializedWorkflow = JSON.stringify(workflowDefinition);
    expect(serializedWorkflow).not.toContain('"credentials"');
    expect(serializedWorkflow).not.toMatch(
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
    );
    expect(serializedWorkflow).toContain(
      "TASKFENCE_ALERT_RECIPIENT_EMAIL",
    );
  });

  test("retains reduced successful executions for a seven-day audit trail", () => {
    expect(workflowDefinition.settings.saveDataSuccessExecution).toBe("all");
  });

  test("leaves retry and duplicate suppression to the broker outbox", () => {
    expect(JSON.stringify(workflowDefinition)).not.toContain(
      "$getWorkflowStaticData",
    );
    expect(JSON.stringify(workflowDefinition)).not.toContain(
      "isAlreadyDelivered",
    );
  });

  test("acknowledges a verified event only after Gmail delivery", () => {
    const verificationConnections =
      workflowDefinition.connections["Verify Signature and Disclosure Shape"]
        ?.main;
    expect(verificationConnections?.[0]?.[0]?.node).toBe(
      "Send Reduced Alert Through Gmail",
    );
    expect(
      workflowDefinition.connections["Send Reduced Alert Through Gmail"]?.main[0]?.[0]
        ?.node,
    ).toBe("Build Accepted Alert Response");
    expect(
      workflowDefinition.connections["Build Accepted Alert Response"]?.main[0]?.[0]
        ?.node,
    ).toBe("Acknowledge Accepted Alert");
  });

  test("explains each verified email in plain English and technical terms", () => {
    const gmailNode = requireWorkflowNode(
      "Send Reduced Alert Through Gmail",
    );
    expect(gmailNode.parameters.message).toContain("PLAIN ENGLISH");
    expect(gmailNode.parameters.message).toContain("What happened:");
    expect(gmailNode.parameters.message).toContain("RECOMMENDED ACTION");
    expect(gmailNode.parameters.message).toContain("TECHNICAL RECORD");
    expect(gmailNode.parameters.message).toContain("$json.eventType");
    expect(gmailNode.parameters.message).toContain("$json.eventId");
    expect(gmailNode.parameters.message).toContain("$json.source");
    expect(gmailNode.parameters.message).toContain("$json.schemaVersion");
    expect(gmailNode.parameters.message).toContain(
      "not proof of an attack and not an automatic shutdown",
    );
    for (const eventTypeWithSpecificAction of [
      "client-rate-limit-reached",
      "concurrency-limit-reached",
      "daily-budget-reached",
      "daily-budget-storage-unavailable",
      "invalid-trusted-clock",
      "invalid-browser-origin",
      "oversized-request-body",
      "verified-client-milestone-reached",
      "circuit-breaker-opened",
    ]) {
      expect(gmailNode.parameters.message).toContain(
        `'${eventTypeWithSpecificAction}'`,
      );
    }
  });

  test("ships inactive until John attaches and authorizes the Gmail credential", () => {
    expect(workflowDefinition.active).toBe(false);
    expect(workflowDefinition.meta.templateCredsSetupCompleted).toBe(false);
  });
});
