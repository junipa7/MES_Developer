SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[MachineStop] (
    [StopID] int IDENTITY(1, 1) NOT NULL,
    [Machine] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StopCode] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Status] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StopTime] datetime NOT NULL,
    [StopReason] varchar(4000) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StopWorker] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [PrevStatus] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [ReleaseTime] datetime NOT NULL,
    [ReleaseReason] varchar(4000) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [ReleaseWorker] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_MachineStop] PRIMARY KEY CLUSTERED ([StopID] ASC)
);
GO
