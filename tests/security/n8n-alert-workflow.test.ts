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

  test("acknowledges a new event only after Gmail and durable deduplication", () => {
    const duplicateDecisionConnections =
      workflowDefinition.connections["Already Delivered?"]?.main;
    expect(duplicateDecisionConnections?.[0]?.[0]?.node).toBe(
      "Acknowledge Previously Delivered Alert",
    );
    expect(duplicateDecisionConnections?.[1]?.[0]?.node).toBe(
      "Send Reduced Alert Through Gmail",
    );
    expect(
      workflowDefinition.connections["Send Reduced Alert Through Gmail"]?.main[0]?.[0]
        ?.node,
    ).toBe("Record Delivered Event Identifier");
    expect(
      workflowDefinition.connections["Record Delivered Event Identifier"]?.main[0]?.[0]
        ?.node,
    ).toBe("Acknowledge Accepted Alert");
  });

  test("ships inactive until John attaches and authorizes the Gmail credential", () => {
    expect(workflowDefinition.active).toBe(false);
    expect(workflowDefinition.meta.templateCredsSetupCompleted).toBe(false);
  });
});
