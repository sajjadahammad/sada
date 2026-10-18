const fs = require('fs');

const envContent = fs.readFileSync('.env', 'utf8');
const match = envContent.match(/IFM_API_KEY=['"]?([^'"\r\n]+)['"]?/);
const apiKey = match ? match[1].trim() : '';

async function testMultiTurnTool() {
  console.log('--- Testing Multi-Turn Tool Resolution with K2 Horizon ---');

  const tools = [
    {
      type: 'function',
      function: {
        name: 'search_notes',
        description: 'Search through user voice notes by keyword or query',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'The search query or keyword' }
          },
          required: ['query']
        }
      }
    }
  ];

  // Turn 1
  const messages = [
    {
      role: 'system',
      content: 'You are Sada Agent, an assistant that manages voice notes and tasks. Always cite note IDs.'
    },
    {
      role: 'user',
      content: 'Find my notes about the marketing website redesign.'
    },
    {
      role: 'assistant',
      content: '\n',
      reasoning: 'The user wants to find notes about a marketing website redesign. I should search for relevant notes using the search_notes tool with an appropriate query.\n',
      tool_calls: [
        {
          id: '5b0033de7',
          type: 'function',
          function: {
            name: 'search_notes',
            arguments: '{"query": "marketing website redesign"}'
          }
        }
      ]
    },
    {
      role: 'tool',
      tool_call_id: '5b0033de7',
      content: JSON.stringify({
        results: [
          {
            id: 'note_101',
            title: 'Client Call - Landing Page Refresh',
            snippet: 'Client requested modern hero section with dark mode and 3 testimonial cards before Friday.'
          }
        ]
      })
    }
  ];

  const res = await fetch('https://api.ifm.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'IFM/K2-Horizon-375B-A23B',
      messages: messages,
      tools: tools,
      max_tokens: 500
    })
  });

  console.log('Multi-turn Status:', res.status);
  const data = await res.json();
  console.log('Multi-turn Response:', JSON.stringify(data, null, 2));
}

testMultiTurnTool();
