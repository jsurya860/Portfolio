# Review sheet: questions eg01 to eg44

These 44 questions are in `src/exam/bank-g.ts`. They were reviewed and added to the mock exams and practice on 2026-12-27. `eg01` to `eg11` are Exam level, and `eg12` to `eg44` are Challenge.

**How to review**

1. Answer part 1 without looking at part 2. For calculations, work them out on paper.
2. Compare your answers with part 2.
3. If you chose differently, or think two options could be right, note the id and the reason. That question must be fixed or dropped.
4. Check that the difficulty feels right. It decides which paper the question goes into.

The options are in the file's order here. On the site they are shuffled.

## Part 1: questions

### eg01

Which of these is a benefit of the whole-team approach?

- A. It removes the need to plan and monitor the testing
- B. It gives testers a high degree of independence
- C. It lets the team use its different skills together
- D. It makes one person clearly responsible for quality

### eg02

A ride-sharing app is almost ready for release. Testing shows that 95% of the planned tests passed and that two serious defects are still open. How does testing contribute to success here?

- A. It gives stakeholders information for the release decision
- B. It takes the release decision instead of the stakeholders
- C. It repairs the two open defects before the app is released
- D. It guarantees that the release will succeed

### eg03

A company requires every project to use the same test process and the same report template. A new team would have chosen a lighter process. Which contextual factor shaped its testing?

- A. Business domain, such as legal regulations
- B. Technical factors, such as the product architecture
- C. Organizational factors, such as existing policies
- D. Team members, such as their level of experience

### eg04

The rule for calculating refunds changes. The team has kept traceability between requirements, test cases and defects. What does this traceability show most directly?

- A. Whether the new refund rule is a good idea
- B. How long the change to the code will take
- C. Which test cases may have to change
- D. Which developer should change the code

### eg05

In a small team, Maya plans the testing and monitors its progress. Maya also designs test cases and runs them. Which statement is correct?

- A. Maya performs both the test management role and the testing role
- B. Maya performs only the testing role, because the team is small
- C. Maya has to give up one role, because one person cannot hold both
- D. Maya performs only the test management role, which includes design

### eg06

A development team’s product is tested by testers from a different department of the same company. Which degree of independence is this?

- A. No independence
- B. Some independence
- C. High independence
- D. Very high independence

### eg07

In a retrospective, a team finds that unclear requirements led to wrong test cases. It agrees that testers will join the requirements workshops. What should happen next?

- A. The improvement is recorded for the test team, as it is about testing
- B. The wrong test cases are corrected, and the topic is closed
- C. The improvement is recorded and followed up
- D. The improvement is recorded and looked at again when the project ends

### eg08

A team wants to apply shift left to its performance testing. Which step does this best?

- A. Ask an outside company to test the finished system
- B. Measure the response times of components as they are built
- C. Leave out the performance tests of the complete system
- D. Repeat the performance tests more often after each release

### eg09

In a review, which role decides what will be reviewed and provides the staff and time for it?

- A. Author
- B. Manager
- C. Moderator
- D. Review leader

### eg10

Which practice should be avoided, because it makes reviews less successful?

- A. Using the results to evaluate the participants
- B. Giving the participants enough time to prepare
- C. Dividing a long document into small parts
- D. Training the participants to fulfil their roles

### eg11

A team wants to know which branches of the code its automated tests have exercised. Which type of tool gives this information?

- A. Static testing tools
- B. Test design and test implementation tools
- C. Test execution and test coverage tools
- D. Test management tools

### eg12

Test results are used both in testing and in quality assurance (QA). Which use belongs to QA?

- A. To show how good the current build is
- B. To judge how well the test process is working
- C. To correct the defects that the tests revealed
- D. To choose which failed tests to run again

### eg13

Which statement describes the whole-team approach correctly?

- A. Everyone must work in one building, and testers are responsible for quality
- B. Anyone with the right skills can do a task, and testers are responsible for quality
- C. Anyone with the right skills can do a task, and all are responsible for quality
- D. Everyone must be able to do every task, and all are responsible for quality

### eg14

An automated regression suite has run unchanged every night for a year. It rarely finds new defects. A manager wants to delete it because “tests wear out”. What is the best advice?

- A. Run it twice every night, so that it finds more of the new defects
- B. Keep it as the only suite, because the principle is about manual tests
- C. Delete it, because repeated tests no longer have any value
- D. Keep it for regression testing, and add new tests to find new defects

### eg15

Which task belongs to test design?

- A. Creating the test data
- B. Defining what test data will be needed
- C. Prioritizing the test conditions
- D. Checking that the test environment is set up correctly

### eg16

A team creates a simulator that takes the place of a bank’s server during its tests. The simulator is testware. Which test activity produces it?

- A. Test design
- B. Test execution
- C. Test implementation
- D. Test planning

### eg17

A team can trace its test results to product risks, but it has no links to the requirements. What can it evaluate with the links it has?

- A. The residual risk in the test object
- B. Which requirements have no test case yet
- C. Which tests a changed requirement affects
- D. Whether the requirements are complete

### eg18

Which way of sharing the testing work is usually best for a project, considering independence?

- A. Developers do all test levels, because they know the code better than others
- B. Developers test components, testers the system, and users test for acceptance
- C. An outside company does all test levels, because it is the most independent
- D. A test team does all test levels, so that developers can focus on writing code

### eg19

Which of these is a good testing practice in every software development lifecycle?

- A. Testers review a work product after its final version has been approved
- B. Test analysis for a level starts when the code for that level is complete
- C. Test analysis for a level starts during the matching development phase
- D. All test levels have the same objectives, to make their results comparable

### eg20

What do TDD, ATDD and BDD have in common?

- A. Tests are deleted once the code has passed them
- B. Tests are derived from the acceptance criteria
- C. Tests are defined before the code is written
- D. Tests are written in the Given/When/Then format

### eg21

First, developers check that the search and booking components of a hotel app exchange data correctly. Later, testers check that the app exchanges data correctly with a bank’s payment system. Which test levels are these, in this order?

- A. Component integration testing, then system integration testing
- B. Component testing, then system integration testing
- C. Component integration testing, then system testing
- D. System integration testing, then component integration testing

### eg22

A defect in the discount calculation has been fixed. The team runs three tests:

Test 1 repeats the steps that showed the failure.  
Test 2 is new and covers the code that was changed for the fix.  
Test 3 checks the invoices, which passed before the fix.

Which of these tests are confirmation testing?

- A. Test 1 only
- B. Tests 1 and 3
- C. Tests 1 and 2
- D. Tests 1, 2 and 3

### eg23

An Agile team has automated its regression tests. Requirements change often, and documentation is kept light. Which kind of manual testing suits this team best?

- A. Experience-based testing, with little design work in advance
- B. Scripted testing, with detailed test cases for every requirement
- C. No manual testing at all, because the regression tests are automated
- D. Acceptance testing only, after the last iteration is complete

### eg24

A company has just introduced shift left. A manager now wants to cancel system testing and expects costs to fall at once. Which TWO statements should the test lead make?

**Select TWO options.**

- A. Shift left only works if all the tests are automated first
- B. Testing later in the lifecycle must not be neglected
- C. Only the testers need to be convinced of the change
- D. Costs may rise early in the process and fall later
- E. System testing is not needed if the requirements were reviewed early

### eg25

Lena decides who will take part in a review and organizes the time and place. In the review meeting, Lena also manages the time and makes sure that everyone can speak freely. Which TWO roles does Lena have?

**Select TWO options.**

- A. Moderator
- B. Manager
- C. Author
- D. Scribe
- E. Review leader

### eg26

Which of these can be reviewed by people, but is NOT suitable for static analysis with a tool?

- A. A configuration file with a fixed syntax
- B. The source code of a payment component
- C. A design model in a formal notation
- D. A handwritten note of a customer’s wishes

### eg27

A payment module has two problems: some of its code can never be reached, and it responds too slowly. Which kind of testing is suited to finding each problem?

- A. Dynamic testing for both, because the module can be executed
- B. Static testing for both, because the source code is available
- C. Static testing for the unreachable code, dynamic testing for the response time
- D. Dynamic testing for the unreachable code, static testing for the response time

### eg28

A team wants to review safety-critical code. Its main aim is to find as many anomalies as possible, using the complete review process and collecting metrics. The author offers to be the scribe. What should the team do?

- A. Hold an inspection, with the author as scribe
- B. Hold an inspection, with someone else as scribe
- C. Hold a walkthrough, with the author as leader
- D. Hold a technical review, with the author as scribe

### eg29

Two sets of tests exist for a booking module. Set 1 was derived from the requirements, and set 2 from the code. By mistake, one requirement was never implemented. Which set is likely to reveal this?

- A. Set 1, because it is based on the behaviour that was specified
- B. Both sets, because they test the same booking module
- C. Neither set, because code that does not exist cannot be tested
- D. Set 2, because it is based on the actual structure of the code

### eg30

IF a > 0 THEN  
    x = 1  
ELSE  
    x = 2  
ENDIF  
IF b > 0 THEN  
    x = x + 1  
ENDIF

Two tests have been run: (a = 1, b = 1) and (a = 0, b = 1). What coverage do they achieve together?

- A. 100% branch coverage, but less than 100% statement coverage
- B. 100% statement coverage, but less than 100% branch coverage
- C. 100% statement coverage and 100% branch coverage
- D. Less than 100% statement coverage and less than 100% branch coverage

### eg31

A tester studies failures reported for other wallet apps and lists the defects that could cause them. The tester then designs tests that try to expose each defect on the list. Which approach is this?

- A. Error guessing, using fault attacks
- B. Checklist-based testing, using quality criteria
- C. Equivalence partitioning, using invalid values
- D. Exploratory testing, using a test charter

### eg32

Which description fits session-based exploratory testing?

- A. A tester follows prepared steps for 90 minutes and then reports what passed
- B. A tester explores with no aim or time limit and then lists the defects found
- C. A tester explores for 90 minutes with a charter and then discusses the results
- D. A tester works through a checklist for 90 minutes and then updates the list

### eg33

User story: “As a passenger, I want to cancel my ticket, so that I get my money back.” Which is the best acceptance criterion for this story?

- A. Passengers who travel every week are offered a cheaper monthly ticket
- B. The refund function uses the same programming language as the app
- C. Passengers get a quick refund if they cancel in good time
- D. Tickets cancelled 24 hours or more before departure are refunded in full

### eg34

A field accepts whole numbers from 10 to 50. Tests have been run with 9, 10, 30, 50 and 51. The team uses 3-value boundary value analysis for the two boundaries of the valid range, 10 and 50. What coverage do the tests achieve?

- A. 67%
- B. 80%
- C. 83%
- D. 100%

### eg35

A phone lock has these valid transitions:

Active –correct PIN→ Active  
Active –wrong PIN→ Warning  
Warning –correct PIN→ Active  
Warning –wrong PIN→ Blocked  
Blocked –reset→ Active

Every test starts in Active. Two tests have been run:  
Test 1: correct PIN, wrong PIN, correct PIN  
Test 2: wrong PIN, wrong PIN

Which further test gives 100% valid transitions coverage?

- A. reset, wrong PIN, wrong PIN
- B. wrong PIN, wrong PIN, reset
- C. wrong PIN, reset, correct PIN
- D. wrong PIN, correct PIN, wrong PIN

### eg36

The test budget is used up. Five planned tests have not been run, and the release is due tomorrow. Which statement is correct?

- A. Testing may end if the stakeholders review and accept the risk
- B. Testing may end if the test team alone accepts the remaining risk
- C. Testing must continue until all the planned tests have been run
- D. Testing may end, because the budget was a condition for starting it

### eg37

In the testing quadrants, which test is business facing and supports the team?

- A. A component test that runs in the CI process
- B. A load test that measures the booking service
- C. A usability test with bus passengers
- D. A functional test that checks an acceptance criterion

### eg38

A delivery app may sometimes show wrong delivery times. The company prepares for this: if it happens after the release, support staff will phone the customers affected. Which response to the risk is this?

- A. Contingency plan
- B. Risk transfer
- C. Risk acceptance
- D. Risk mitigation by testing

### eg39

A defect report contains the test steps, the test environment and the text “found in the latest version”. Three newer builds have been made since then, and a developer cannot reproduce the defect. Which missing information would BEST help the developer to reproduce the defect?

- A. The version in which the fix is planned
- B. The date on which the defect was found
- C. The severity and the priority of the defect
- D. The unique version of the test item

### eg40

A team uses three-point estimation, E = (a + 4m + b) / 6, for two tasks. The values are in hours:

Test design: optimistic a = 2, most likely m = 4, pessimistic b = 12  
Test execution: optimistic a = 4, most likely m = 7, pessimistic b = 10

What is the total estimate for both tasks?

- A. 11 hours
- B. 12 hours
- C. 13 hours
- D. 22 hours

### eg41

Four tests are run one after another without breaks, starting at 9:00. Each takes one hour. The team uses risk-based prioritization:

Test P: risk level 20  
Test Q: risk level 15, needs a device that is free from 11:00  
Test R: risk level 10, can only run after test S  
Test S: risk level 5

Which order is best?

- A. P, Q, R, S
- B. S, P, Q, R
- C. P, S, Q, R
- D. P, S, R, Q

### eg42

Rule: passengers aged 12 or under pay half price. A tester finds that passengers aged exactly 12 are wrongly charged the full price. All other ages are charged correctly.

The defect report says: “Expected: Rs 50. Actual: Rs 100.” Which test step completes the report best?

- A. Buy a ticket with a full price of Rs 100 for a passenger aged 12
- B. Buy a ticket with a full price of Rs 100 for a passenger aged 13
- C. Buy a ticket at the usual full price for a passenger aged 12
- D. Buy a ticket with a full price of Rs 100 for a child

### eg43

Which statement about test tools is correct?

- A. Only a tool that runs tests automatically counts as a test tool
- B. A test management tool measures how much of the code was executed
- C. A static analysis tool can only check a program while it is running
- D. A spreadsheet that is used to prepare test data is a test tool

### eg44

A manager expects four things from a new test automation tool. Which expectation is realistic?

- A. The vendor supports the tool for as long as a team needs it
- B. The tool can take over the critical thinking of the testers
- C. Tests are run in the same order and with the same frequency
- D. The effort to maintain test scripts is easy to estimate

## Part 2: answers

### eg01: C

LO 1.5.2, K1, Exam level

The whole-team approach improves communication and collaboration, and it uses the different skills in the team for the benefit of the project.

- A. Wrong. Testing still has to be managed.
- B. Wrong. Working closely with developers lowers independence.
- C. Right. Combining skills creates synergy for the project.
- D. Wrong. Everyone is responsible for quality.

### eg02: A

LO 1.2.1, K2, Exam level

Testing evaluates the quality of the test object directly. This information supports decisions such as whether to release.

- A. Right. The results show the current quality and the remaining risk.
- B. Wrong. Testing informs the decision. Stakeholders make it.
- C. Wrong. Repairing defects is debugging, not testing.
- D. Wrong. Testing reduces risk but cannot guarantee success.

### eg03: C

LO 1.4.2, K2, Exam level

Organizational factors include the structure of the organization, its existing policies and the practices it uses.

- A. Wrong. The rule comes from the company, not from the law.
- B. Wrong. The architecture of the product plays no part here.
- C. Right. A company-wide rule is an organizational policy.
- D. Wrong. The team’s own wish was not followed.

### eg04: C

LO 1.4.4, K2, Exam level

Good traceability makes it possible to determine the impact of a change, for example which test cases belong to a changed requirement.

- A. Wrong. Stakeholders have to judge the rule itself.
- B. Wrong. That needs an estimate.
- C. Right. The links lead from the changed requirement to its test cases.
- D. Wrong. Traceability links work products, not people to tasks.

### eg05: A

LO 1.4.5, K2, Exam level

The test management role focuses on planning, monitoring, control and completion. The testing role focuses on analysis, design, implementation and execution. One person can hold both.

- A. Right. Maya does the main tasks of both roles.
- B. Wrong. Planning and monitoring belong to the test management role.
- C. Wrong. One person may take on both roles at the same time.
- D. Wrong. Test design belongs to the testing role.

### eg06: C

LO 1.5.3, K2, Exam level

Independence grows with the distance from the author: the author, peers in the team, testers from elsewhere in the organization, and testers from outside it.

- A. Wrong. This is when authors test their own work.
- B. Wrong. This is when peers from the author’s own team do the testing.
- C. Right. The testers are outside the author’s team but inside the organization.
- D. Wrong. This needs testers from outside the organization.

### eg07: C

LO 2.1.6, K2, Exam level

Results of retrospectives should be recorded, and it is important to follow up the recommended improvements.

- A. Wrong. It also concerns the people who write the requirements.
- B. Wrong. This repairs the result of the problem, not its cause.
- C. Right. Without follow-up, nothing would change.
- D. Wrong. Then the same problem could return in every iteration until the end.

### eg08: B

LO 2.1.5, K2, Exam level

Shift left means testing earlier. Performance testing often waits for a complete system, but it can start with single components where possible.

- A. Wrong. This changes who tests, not when.
- B. Right. Non-functional testing can start at the component test level.
- C. Wrong. Shift left does not mean neglecting later testing.
- D. Wrong. Testing after a release is late, not early.

### eg09: B

LO 3.2.3, K1, Exam level

The manager decides what is to be reviewed and provides resources, such as staff and time.

- A. Wrong. The author creates the work product and fixes it.
- B. Right. The manager selects the work product and provides the resources.
- C. Wrong. The moderator makes sure that review meetings run effectively.
- D. Wrong. The review leader takes responsibility for the review and organizes it, but does not provide the resources.

### eg10: A

LO 3.2.5, K1, Exam level

Reviews need clear objectives, but evaluating the participants must never be one of them. People would stop speaking openly about problems.

- A. Right. Evaluating participants should never be an objective of a review.
- B. Wrong. Adequate preparation time is a success factor.
- C. Wrong. Small parts help reviewers to stay concentrated.
- D. Wrong. Adequate training is a success factor.

### eg11: C

LO 6.1.1, K2, Exam level

Test execution and test coverage tools facilitate automated test execution and coverage measurement.

- A. Wrong. These support reviews and static analysis, without running tests.
- B. Wrong. These help to generate test cases, test data and test procedures.
- C. Right. They run automated tests and measure coverage.
- D. Wrong. These help to manage requirements, tests, defects and configuration.

### eg12: B

LO 1.2.2, K1, Challenge

Testing is product-oriented and corrective. QA is process-oriented and preventive, and test results give it feedback on the development and test processes.

- A. Wrong. This is about the product, so it belongs to testing.
- B. Right. QA looks at processes and how to improve them.
- C. Wrong. In testing, the results are used to fix defects.
- D. Wrong. This is part of the test work on the product.

### eg13: C

LO 1.5.2, K1, Challenge

Any team member with the necessary knowledge and skills can perform any task, and everyone is responsible for quality.

- A. Wrong. The workspace can be virtual, and quality is everyone’s responsibility.
- B. Wrong. Responsibility for quality is shared by everyone.
- C. Right. Both halves of the statement are correct.
- D. Wrong. Only people with the necessary knowledge and skills do a task.

### eg14: D

LO 1.3.1, K2, Challenge

Repeated tests become less effective at finding new defects, so tests must be changed or added. Repeating them still helps to show that existing functions have not been broken.

- A. Wrong. Running the same tests more often does not make them find new kinds of defects.
- B. Wrong. The principle applies to automated tests too, so new tests are still needed.
- C. Wrong. Repeating the same tests can be useful in automated regression testing.
- D. Right. This keeps its benefit and deals with the principle.

### eg15: B

LO 1.4.1, K2, Challenge

Test design answers the question “how to test?”. It includes creating test cases, defining test data requirements and designing the test environment.

- A. Wrong. Test data is created or acquired in test implementation.
- B. Right. Test design defines the test data requirements.
- C. Wrong. Test conditions are defined and prioritized in test analysis.
- D. Wrong. The environment is built and verified in test implementation.

### eg16: C

LO 1.4.3, K2, Challenge

Test implementation produces what is needed to run the tests, including test procedures, test scripts, test data and test environment items such as simulators.

- A. Wrong. It defines what the environment needs, but does not build it.
- B. Wrong. Its work products are test logs and defect reports.
- C. Right. Stubs, drivers and simulators are test environment items, which are created here.
- D. Wrong. Its work products include the test plan, the schedule and the risk register.

### eg17: A

LO 1.4.4, K2, Challenge

Different links answer different questions. Tracing test results to risks can be used to evaluate the level of residual risk.

- A. Right. Results linked to risks show which risks are still open.
- B. Wrong. This needs links between requirements and test cases.
- C. Wrong. This also needs links to the requirements.
- D. Wrong. Links from results to risks say nothing about this.

### eg18: B

LO 1.5.3, K2, Challenge

For most projects, it is best to test with multiple levels of independence, because each group finds different kinds of defects.

- A. Wrong. Developers’ biases can hide defects that others would see.
- B. Right. This combines several degrees of independence.
- C. Wrong. Independence does not replace familiarity with the product.
- D. Wrong. Developers can find many defects in their own code efficiently, and may lose their sense of responsibility for quality.

### eg19: C

LO 2.1.2, K1, Challenge

Test analysis and design for a given test level should begin during the corresponding development phase.

- A. Wrong. They should be involved as soon as drafts are available.
- B. Wrong. This is too late and goes against early testing.
- C. Right. This follows the principle of early testing.
- D. Wrong. Each level should have specific and different objectives.

### eg20: C

LO 2.1.3, K1, Challenge

All three approaches define tests first and use them to direct development. This supports early testing and shift left.

- A. Wrong. The tests may be kept as automated tests.
- B. Wrong. This describes ATDD, not all three.
- C. Right. All three are test-first approaches.
- D. Wrong. This is typical of BDD, not of all three.

### eg21: A

LO 2.2.1, K2, Challenge

Component integration testing covers interfaces between components. System integration testing covers interfaces with other systems and external services.

- A. Right. First two components of one system, then two separate systems.
- B. Wrong. Component testing tests components in isolation, not their interaction.
- C. Wrong. System testing looks at the behaviour of the whole app, not at its interface with another system.
- D. Wrong. These are the right levels in the wrong order.

### eg22: C

LO 2.2.3, K2, Challenge

Confirmation testing can repeat the tests that failed and add new tests for the changes that were needed to fix the defect. Regression testing checks that the change has not harmed anything else.

- A. Wrong. New tests that cover the changes made for the fix are confirmation testing too.
- B. Wrong. Test 3 looks for side effects of the fix, so it is regression testing.
- C. Right. Both check that the original defect has been fixed.
- D. Wrong. Test 3 does not check the fix. It is regression testing.

### eg23: A

LO 2.1.1, K2, Challenge

In Agile projects, most manual testing tends to use experience-based techniques, which do not require extensive test analysis and design in advance.

- A. Right. It does not need extensive prior analysis and design.
- B. Wrong. Detailed scripts would need constant updates as the requirements change.
- C. Wrong. Automated regression tests do not explore new behaviour.
- D. Wrong. In Agile development, testing takes place in every iteration.

### eg24: B and D

LO 2.1.5, K2, Challenge

Shift left means testing earlier, not skipping later testing. It may cost more at first and is expected to save effort or costs later.

- A. Wrong. Reviews, for example, are a way to shift left without automation.
- B. Right. Shift left adds earlier testing. It does not remove later testing.
- C. Wrong. It is important that stakeholders are convinced too.
- D. Right. Extra training and effort come first, and the savings follow.
- E. Wrong. Reviews and system testing find different defects.

### eg25: A and E

LO 3.2.3, K1, Challenge

The review leader has overall responsibility and organizes the review. The moderator, also called the facilitator, makes sure that the meetings run effectively.

- A. Right. The moderator runs the meeting, manages its time and keeps it a safe place to speak.
- B. Wrong. The manager decides what is reviewed and provides staff and time, but does not organize the review.
- C. Wrong. The author creates the work product and fixes it.
- D. Wrong. The scribe collates anomalies and records decisions.
- E. Right. The review leader decides who will be involved and organizes when and where the review takes place.

### eg26: D

LO 3.1.1, K1, Challenge

Any work product that people can read and understand can be reviewed. Static analysis also needs a structure to check against, such as a formal syntax.

- A. Wrong. Text with a formal syntax can be checked by a tool.
- B. Wrong. Code has a formal syntax, so a tool can check it.
- C. Wrong. A model has a structure that a tool can check.
- D. Right. It has no formal structure that a tool could check.

### eg27: C

LO 3.1.3, K2, Challenge

Static testing can find unreachable code. Performance depends on executing the code, so it is measured with dynamic testing.

- A. Wrong. Running the module cannot execute code that is never reached.
- B. Wrong. Response time is measured by running the software.
- C. Right. Each problem is matched with the testing that can find it.
- D. Wrong. The two are swapped.

### eg28: B

LO 3.2.4, K2, Challenge

An inspection is the most formal review type. It follows the complete process, aims to find the maximum number of anomalies and collects metrics. The author cannot be the review leader or scribe.

- A. Wrong. In an inspection, the author cannot act as scribe.
- B. Right. The review type fits the aim, and the author does not take the role of scribe.
- C. Wrong. A walkthrough does not have to follow the complete process or collect metrics.
- D. Wrong. The main aims of a technical review are consensus and decisions about a technical problem.

### eg29: A

LO 4.1.1, K2, Challenge

Black-box tests come from the specified behaviour, so they can show that something is missing. White-box tests come from the code that exists.

- A. Right. A test for the missing requirement will fail.
- B. Wrong. The two sets are based on different information.
- C. Wrong. A test can still check whether the required behaviour is there.
- D. Wrong. The code does not contain the missing function, so set 2 has no test for it.

### eg30: B

LO 4.3.2, K2, Challenge

The tests execute x = 1, x = 2 and x = x + 1, so every statement has run. The branch in which b > 0 is false has not been exercised.

- A. Wrong. This is impossible: full branch coverage always includes full statement coverage.
- B. Right. All statements ran, but the second condition was never false.
- C. Wrong. No test uses b ≤ 0, so one branch is missing.
- D. Wrong. Every statement was executed at least once.

### eg31: A

LO 4.4.1, K2, Challenge

Error guessing uses knowledge of past failures, including those in similar applications. Fault attacks are a methodical way to do it.

- A. Right. Fault attacks start from a list of possible errors, defects and failures.
- B. Wrong. A checklist holds test conditions to check, not defects to provoke.
- C. Wrong. Partitions come from the specification, not from known failures.
- D. Wrong. Here the tests are designed from a list first, not while exploring.

### eg32: C

LO 4.4.2, K2, Challenge

Session-based testing gives exploratory testing a structure: a defined time box, a test charter with objectives, and usually a debriefing.

- A. Wrong. Following prepared steps is scripted testing.
- B. Wrong. A session has a time box and is guided by test objectives.
- C. Right. It has a time box, a charter and a debriefing.
- D. Wrong. This is checklist-based testing.

### eg33: D

LO 4.5.2, K2, Challenge

Acceptance criteria are conditions that the implementation must meet to be accepted. They should be well defined, unambiguous and within the scope of the story.

- A. Wrong. This goes beyond the user story.
- B. Wrong. This is about how the software is built, not what stakeholders will accept.
- C. Wrong. “Quick” and “in good time” are not defined, so this cannot be checked.
- D. Right. It is well defined, and both sides of the limit can be tested.

### eg34: A

LO 4.2.2, K3, Challenge

For each boundary, take the value and both neighbours: 9, 10, 11 and 49, 50, 51. The tests cover 9, 10, 50 and 51, so coverage is 4 / 6 = 67%. The values 11 and 49 are missing.

- A. Right. 4 of the 6 values have been tested: 9, 10, 50 and 51.
- B. Wrong. This divides 4 useful tests by all 5 tests that were run.
- C. Wrong. This counts 30 as a boundary value (5 / 6), but it is not next to a boundary.
- D. Wrong. This would be right for 2-value boundary value analysis.

### eg35: B

LO 4.2.4, K3, Challenge

Test 1 covers three transitions, and test 2 adds Warning to Blocked. Only Blocked –reset→ Active is missing. Blocked is reached by two wrong PINs, and then reset is used.

- A. Wrong. Reset is not a valid event in Active.
- B. Right. It reaches Blocked and then uses the missing transition.
- C. Wrong. After one wrong PIN the state is Warning, where reset is not a valid event.
- D. Wrong. This only repeats transitions that are already covered.

### eg36: A

LO 5.1.3, K2, Challenge

Running out of time or budget can be a valid exit criterion, if the stakeholders have reviewed and accepted the risk of going live without further testing.

- A. Right. The people affected by the risk have to know it and accept it.
- B. Wrong. The decision belongs to the stakeholders.
- C. Wrong. Running out of budget can be a valid exit criterion.
- D. Wrong. A condition for starting is an entry criterion. It does not say when to stop.

### eg37: D

LO 5.1.7, K2, Challenge

Q2 is business facing and supports the team. It contains functional tests, examples and user story tests, which check the acceptance criteria.

- A. Wrong. It supports the team but is technology facing (Q1).
- B. Wrong. It is technology facing and critiques the product (Q4).
- C. Wrong. It is business facing but critiques the product (Q3).
- D. Right. It guides development from the business point of view (Q2).

### eg38: A

LO 5.2.4, K2, Challenge

A contingency plan prepares actions for the case that the risk occurs. It does not make the event less likely.

- A. Right. It says what to do if the risk becomes a real problem.
- B. Wrong. Transfer would hand the risk to another party, such as an insurer.
- C. Wrong. Acceptance would mean living with the risk without preparing a response.
- D. Wrong. Phoning customers does not reduce the risk level through testing.

### eg39: D

LO 5.4.1, K2, Challenge

With configuration management, test items are uniquely identified and version controlled, and testware refers to them unambiguously. “The latest version” changes its meaning with every build.

- A. Wrong. This helps with planning, but does not show what was tested.
- B. Wrong. A date does not identify a build, because several can exist on one day.
- C. Wrong. These help to decide when to fix it, not how to reproduce it.
- D. Right. The developer could then return to exactly the build that was tested.

### eg40: B

LO 5.1.4, K3, Challenge

Design: (2 + 4 × 4 + 12) / 6 = 30 / 6 = 5. Execution: (4 + 4 × 7 + 10) / 6 = 42 / 6 = 7. Total: 5 + 7 = 12 hours.

- A. Wrong. This adds only the most likely values (4 + 7).
- B. Right. 5 hours for design plus 7 hours for execution.
- C. Wrong. This uses the simple average of the three values (6 + 7).
- D. Wrong. This adds the pessimistic values (12 + 10).

### eg41: C

LO 5.1.5, K3, Challenge

At 9:00, P has the highest risk. At 10:00, Q has no device and R must wait for S, so S runs. At 11:00, Q and R can both run, and Q has the higher risk. R runs last.

- A. Wrong. At 10:00 the device for Q is not free, and R would run before S.
- B. Wrong. It is possible, but it delays P, the test with the highest risk, for no reason.
- C. Right. Each hour, the test with the highest risk that can run is chosen.
- D. Wrong. It is possible, but at 11:00 the higher-risk test Q could already run.

### eg42: A

LO 5.5.1, K3, Challenge

The steps must let someone else reproduce the failure and compare the results. That needs both the age that triggers it and the full price: half of Rs 100 is Rs 50.

- A. Right. It gives the exact age and price, so the failure can be repeated and checked.
- B. Wrong. At 13 the full price is correct, so there is no failure.
- C. Wrong. Without the amount, nobody can check why Rs 50 is expected.
- D. Wrong. With a younger child, the failure would not appear.

### eg43: D

LO 6.1.1, K2, Challenge

Test tools support many activities, from management and static testing to execution. In the context of testing, even a spreadsheet is a test tool.

- A. Wrong. Tools can support many other test activities.
- B. Wrong. This is what test coverage tools do.
- C. Wrong. Static analysis does not execute the program.
- D. Right. Any tool that assists in testing is a test tool.

### eg44: C

LO 6.2.1, K1, Challenge

Automation makes testing more consistent and repeatable. Wrong estimates, too much trust in a tool and dependency on its vendor are risks.

- A. Wrong. The vendor may retire the tool or give poor support, which is a risk.
- B. Wrong. Relying on a tool too much is a risk.
- C. Right. This consistency prevents simple human errors.
- D. Wrong. Inaccurate estimates of this effort are a risk.
