SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[ProcessResultHistory] (
    [Event] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Lot] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Seq] smallint NOT NULL,
    [RoutingNo] int NOT NULL,
    [Process] smallint NOT NULL,
    [RepeatSeq] smallint NOT NULL,
    [Work] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [PlanTime] datetime NOT NULL,
    [InputTime] datetime NOT NULL,
    [FinishTime] datetime NOT NULL,
    [InputQty] int NOT NULL,
    [DefectQty] int NOT NULL,
    [ResultQty] int NOT NULL,
    [Machine] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StopTime] int NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL
);
GO
CREATE CLUSTERED INDEX [PK_ProcessResultHistory] ON [dbo].[ProcessResultHistory] ([FinishTime] ASC, [Lot] ASC, [Seq] ASC) WITH (FILLFACTOR = 70);
GO
