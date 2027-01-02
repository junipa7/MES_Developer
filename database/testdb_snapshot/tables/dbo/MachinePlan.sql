SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[MachinePlan] (
    [PlanID] int IDENTITY(1, 1) NOT NULL,
    [Machine] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StopCode] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [PlanDate] datetime NOT NULL,
    [ActionDate] datetime NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_MachinePlan] PRIMARY KEY CLUSTERED ([PlanID] ASC)
);
GO
