// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

// Email regex pattern that matches most common email formats
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;

// Function to extract emails from text
function extractEmails(text: string): string[] {
	const emails = text.match(EMAIL_REGEX) || [];
	// Remove duplicates
	return [...new Set(emails)];
}

// Function to filter emails by domain
function filterEmailsByDomain(emails: string[], domain: string): string[] {
	const normalizedDomain = domain.toLowerCase().replace(/^@/, ''); // Remove @ if user included it
	return emails.filter(email => {
		const emailDomain = email.split('@')[1]?.toLowerCase();
		return emailDomain === normalizedDomain;
	});
}

// Function to show emails in a new document
async function showEmailsInNewDocument(emails: string[]) {
	if (emails.length === 0) {
		vscode.window.showInformationMessage('No email addresses found.');
		return;
	}

	const emailText = emails.join('\n');
	const doc = await vscode.workspace.openTextDocument({
		content: emailText,
		language: 'plaintext'
	});
	
	await vscode.window.showTextDocument(doc);
	vscode.window.showInformationMessage(`Found ${emails.length} email address${emails.length > 1 ? 'es' : ''}.`);
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Email Extractor extension is now active!');

	// Command to extract emails from selection
	const extractFromSelectionCommand = vscode.commands.registerCommand('email-extractor.extractFromSelection', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showErrorMessage('No active text editor found.');
			return;
		}

		const selection = editor.selection;
		if (selection.isEmpty) {
			vscode.window.showWarningMessage('Please select some text first.');
			return;
		}

		const selectedText = editor.document.getText(selection);
		const emails = extractEmails(selectedText);
		showEmailsInNewDocument(emails);
	});

	// Command to extract emails from entire document
	const extractFromDocumentCommand = vscode.commands.registerCommand('email-extractor.extractFromDocument', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showErrorMessage('No active text editor found.');
			return;
		}

		const documentText = editor.document.getText();
		const emails = extractEmails(documentText);
		showEmailsInNewDocument(emails);
	});

	// Command to extract emails by specific domain
	const extractByDomainCommand = vscode.commands.registerCommand('email-extractor.extractByDomain', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showErrorMessage('No active text editor found.');
			return;
		}

		// Ask user for domain
		const domain = await vscode.window.showInputBox({
			prompt: 'Enter domain to filter emails (e.g., gmail.com or @gmail.com)',
			placeHolder: 'gmail.com',
			validateInput: (value) => {
				if (!value || value.trim().length === 0) {
					return 'Please enter a domain';
				}
				// Basic domain validation
				const cleanDomain = value.replace(/^@/, '');
				if (!/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(cleanDomain)) {
					return 'Please enter a valid domain (e.g., gmail.com)';
				}
				return undefined;
			}
		});

		if (!domain) {
			return; // User cancelled
		}

		// Ask if user wants to search in selection or entire document
		const searchScope = await vscode.window.showQuickPick(
			[
				{ label: 'Entire Document', value: 'document' },
				{ label: 'Selected Text', value: 'selection' }
			],
			{
				placeHolder: 'Where to search for emails?'
			}
		);

		if (!searchScope) {
			return; // User cancelled
		}

		let text: string;
		if (searchScope.value === 'selection') {
			const selection = editor.selection;
			if (selection.isEmpty) {
				vscode.window.showWarningMessage('Please select some text first.');
				return;
			}
			text = editor.document.getText(selection);
		} else {
			text = editor.document.getText();
		}

		const allEmails = extractEmails(text);
		const filteredEmails = filterEmailsByDomain(allEmails, domain);
		
		if (filteredEmails.length === 0) {
			vscode.window.showInformationMessage(`No email addresses found for domain: ${domain}`);
			return;
		}

		await showEmailsInNewDocument(filteredEmails);
		vscode.window.showInformationMessage(`Found ${filteredEmails.length} email address${filteredEmails.length > 1 ? 'es' : ''} for domain: ${domain}`);
	});

	context.subscriptions.push(extractFromSelectionCommand, extractFromDocumentCommand, extractByDomainCommand);
}

// This method is called when your extension is deactivated
export function deactivate() {}
